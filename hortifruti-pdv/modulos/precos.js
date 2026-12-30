/* Módulo próprio: PREÇOS SUGERIDOS POR LOCALIZAÇÃO (equivalente a uma DLL do PDV)
   Sugere preço de venda a partir de referência de atacado (CEAGESP/IEA registrada
   em pdv_precos_referencia ou referência inicial editável por categoria) + margem
   configurável, arredondando para ,99. NADA é aplicado sem confirmação na tela:
   o operador seleciona os itens (ou todos sem preço) e confirma antes de gravar.
   Preços já definidos só entram na lista se o operador marcar "mostrar todos"
   e confirmar de novo na aplicação. */
(function(){
'use strict';
const CHAVE='hortifrutiPrecosConfig';
const PADRAO={bairro:'Parque Regina',cidade:'São Paulo/SP',margem:70,arredondar99:true};
let config={...PADRAO};
try{config={...PADRAO,...JSON.parse(localStorage.getItem(CHAVE)||'{}')};}catch(e){}
/* Referência inicial de atacado por categoria (R$/unidade do produto), apenas
   ponto de partida editável na tela — ajuste com a cotação CEAGESP da semana
   ou registre cotações reais no painel de inteligência de mercado. */
const REF_CATEGORIA={frutas:5.50,legumes:3.50,verduras:2.50,temperos:4.00,bebidas:3.00,outros:4.00};
let referencias={}; // nome normalizado -> {preco,fonte,data}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>'R$ '+Number(n||0).toFixed(2).replace('.',',');
function salvarConfig(){localStorage.setItem(CHAVE,JSON.stringify(config));
  try{const cfg=JSON.parse(localStorage.getItem('configuracoes')||'{}');cfg.bairro=config.bairro;cfg.cidade=config.cidade;localStorage.setItem('configuracoes',JSON.stringify(cfg));}catch(e){}}
function sugerido(referencia){
  let v=Number(referencia)*(1+Number(config.margem||0)/100);
  if(config.arredondar99&&v>0)v=Math.max(0.99,Math.ceil(v)-0.01);
  return Math.round(v*100)/100;
}
function referenciaDe(p){
  const r=referencias[norm(p.nome)];
  if(r)return{valor:r.preco,origem:r.fonte+' '+r.data};
  return{valor:REF_CATEGORIA[p.categoria]??4.00,origem:'referência inicial da categoria (edite)'};
}
async function carregarReferencias(){
  const sb=window.pdvAuth?.supabase;if(!sb)return;
  const {data,error}=await sb.from('pdv_precos_referencia')
    .select('produto_nome,preco,unidade,fonte,data_referencia')
    .eq('tipo_mercado','atacado').order('data_referencia',{ascending:false}).limit(500);
  if(error||!data)return;
  referencias={};
  data.forEach(r=>{const k=norm(r.produto_nome);if(!referencias[k])referencias[k]={preco:Number(r.preco),fonte:r.fonte||'CEAGESP',data:r.data_referencia?new Date(r.data_referencia+'T12:00:00').toLocaleDateString('pt-BR'):''};});
}
function listaProdutos(){
  const todos=document.getElementById('precos-mostrar-todos')?.checked;
  const base=(typeof produtos!=='undefined'&&Array.isArray(produtos))?produtos:[];
  return base.filter(p=>todos||!(Number(p.preco)>0)).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
function render(){
  const corpo=document.getElementById('precos-lista');if(!corpo)return;
  document.getElementById('precos-bairro').value=config.bairro;
  document.getElementById('precos-cidade').value=config.cidade;
  document.getElementById('precos-margem').value=config.margem;
  document.getElementById('precos-arredondar').checked=!!config.arredondar99;
  const itens=listaProdutos();
  const semPreco=(typeof produtos!=='undefined'?produtos:[]).filter(p=>!(Number(p.preco)>0)).length;
  document.getElementById('precos-resumo').textContent=
    semPreco+' produto(s) sem preço · referência regional: '+config.bairro+', '+config.cidade+' (atacado CEAGESP/SP + margem)';
  corpo.innerHTML=itens.length?itens.map(p=>{
    const ref=referenciaDe(p),sug=sugerido(ref.valor);
    return '<tr><td><input type="checkbox" class="precos-check" data-id="'+Number(p.id)+'" checked></td>'
      +'<td><strong>'+esc(p.nome)+'</strong><br><small>'+esc(p.categoria)+' · /'+esc(p.unidade)+'</small></td>'
      +'<td>'+(Number(p.preco)>0?brl(p.preco):'<span style="color:#c62828;font-weight:700">sem preço</span>')+'</td>'
      +'<td><input type="number" class="precos-ref" data-id="'+Number(p.id)+'" value="'+ref.valor.toFixed(2)+'" min="0" step="0.01" style="width:86px;padding:6px;border:1px solid #ccc;border-radius:6px"><br><small>'+esc(ref.origem)+'</small></td>'
      +'<td>'+Number(config.margem)+'%</td>'
      +'<td class="precos-sugerido" data-id="'+Number(p.id)+'" style="font-weight:800;color:#256029">'+brl(sug)+'</td></tr>';
  }).join(''):'<tr><td colspan="6">Nenhum produto nesta lista. 🎉</td></tr>';
  corpo.querySelectorAll('.precos-ref').forEach(inp=>inp.addEventListener('input',()=>{
    const cel=corpo.querySelector('.precos-sugerido[data-id="'+inp.dataset.id+'"]');
    if(cel)cel.textContent=brl(sugerido(parseFloat(inp.value)||0));
  }));
}
async function aplicar(somenteSemPreco){
  const corpo=document.getElementById('precos-lista');
  const marcados=[...corpo.querySelectorAll('.precos-check:checked')].map(c=>Number(c.dataset.id));
  const base=(typeof produtos!=='undefined'?produtos:[]);
  let alvos=base.filter(p=>marcados.includes(Number(p.id)));
  if(somenteSemPreco)alvos=alvos.filter(p=>!(Number(p.preco)>0));
  if(!alvos.length)return alert('Nenhum produto selecionado para aplicar.');
  const comPreco=alvos.filter(p=>Number(p.preco)>0).length;
  const aviso='Aplicar o preço sugerido em '+alvos.length+' produto(s) de '+config.bairro+', '+config.cidade
    +' (margem de '+config.margem+'% sobre a referência)?'
    +(comPreco?'\n\n⚠️ '+comPreco+' já têm preço definido e serão ALTERADOS.':'');
  if(!confirm(aviso))return;
  const sb=window.pdvAuth?.supabase;
  let ok=0,falhas=0;
  for(const p of alvos){
    const ref=parseFloat(corpo.querySelector('.precos-ref[data-id="'+Number(p.id)+'"]')?.value)||0;
    const novo=sugerido(ref);
    if(!(novo>0)){falhas++;continue;}
    if(sb){
      const {error}=await sb.from('hortifruti_products').update({preco:novo}).eq('id',p.id);
      if(error){falhas++;continue;}
    }
    p.preco=novo;ok++;
  }
  if(typeof salvarDados==='function')salvarDados('produtos',produtos);
  if(typeof renderProdutos==='function')renderProdutos();
  document.getElementById('precos-status').textContent='✔ '+ok+' preço(s) aplicado(s)'+(falhas?', '+falhas+' falha(s)':'')+'.';
  render();
}
function ligar(){
  const painel=document.getElementById('painel-precos');if(!painel||painel.dataset.ligado)return;
  painel.dataset.ligado='1';
  const aoMudar=()=>{
    config.bairro=document.getElementById('precos-bairro').value.trim()||PADRAO.bairro;
    config.cidade=document.getElementById('precos-cidade').value.trim()||PADRAO.cidade;
    config.margem=Math.max(0,parseFloat(document.getElementById('precos-margem').value)||0);
    config.arredondar99=document.getElementById('precos-arredondar').checked;
    salvarConfig();render();
  };
  ['precos-bairro','precos-cidade','precos-margem','precos-arredondar','precos-mostrar-todos']
    .forEach(id=>document.getElementById(id)?.addEventListener('change',aoMudar));
  document.getElementById('precos-aplicar-selecionados')?.addEventListener('click',()=>aplicar(false));
  document.getElementById('precos-aplicar-sem-preco')?.addEventListener('click',()=>aplicar(true));
  render();
}
window.ModuloPrecos={config:()=>({...config}),sugerido,render,aplicar};
document.addEventListener('pdv-auth-ready',async()=>{await carregarReferencias();ligar();render();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ligar);else ligar();
})();
