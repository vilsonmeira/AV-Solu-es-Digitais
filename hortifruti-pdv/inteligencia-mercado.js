(() => {
'use strict';
const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const months=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const seasonal={
1:[['🍉','Melancia','alta oferta no verão'],['🥭','Manga','boa oferta'],['🍍','Abacaxi','boa oferta'],['🍈','Melão','boa oferta']],
2:[['🍉','Melancia','alta oferta'],['🥭','Manga','boa oferta'],['🍍','Abacaxi','boa oferta'],['🍈','Melão','boa oferta']],
3:[['🥑','Abacate','início de boa oferta'],['🍊','Laranja','safra de cítricos'],['🍈','Mamão','boa oferta'],['🍌','Banana','oferta regular']],
4:[['🥑','Abacate','boa oferta'],['🍊','Laranja','safra de cítricos'],['🍓','Morango','início da temporada'],['🍌','Banana','oferta regular']],
5:[['🍓','Morango','temporada de outono/inverno'],['🍊','Laranja','boa oferta'],['🍋','Limão','boa oferta'],['🥑','Abacate','boa oferta']],
6:[['🍓','Morango','temporada de inverno'],['🍊','Laranja','boa oferta'],['🍋','Mexerica','boa oferta'],['🥑','Abacate','boa oferta']],
7:[['🍓','Morango','temporada de inverno'],['🍊','Laranja','boa oferta'],['🍋','Mexerica','boa oferta'],['🍌','Banana','oferta regular']],
8:[['🍓','Morango','temporada de inverno'],['🍊','Laranja','boa oferta'],['🍋','Limão','boa oferta'],['🍇','Uva','início de oferta']],
9:[['🍇','Uva','boa oferta'],['🍊','Laranja','oferta regular'],['🍍','Abacaxi','oferta regular'],['🥭','Manga','início de oferta']],
10:[['🍇','Uva','boa oferta'],['🥭','Manga','início de safra'],['🍉','Melancia','início de oferta'],['🍈','Mamão','oferta regular']],
11:[['🥭','Manga','safra de primavera/verão'],['🍉','Melancia','boa oferta'],['🍍','Abacaxi','boa oferta'],['🍈','Melão','boa oferta']],
12:[['🍉','Melancia','alta oferta no verão'],['🥭','Manga','boa oferta'],['🍍','Abacaxi','boa oferta'],['🍇','Uva','boa oferta']]
};
function style(){
 if(document.getElementById('intel-style'))return;
 const s=document.createElement('style');s.id='intel-style';
 s.textContent='.intel-wrap{display:grid;gap:12px;margin:0 0 16px}.intel-card{background:#fff;border:1px solid #dce8d8;border-radius:13px;padding:14px;box-shadow:0 2px 8px #00000008}.intel-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}.intel-head h3{color:#256029;font-size:1.02rem;margin:0 0 5px}.intel-muted{color:#667064;font-size:.78rem;line-height:1.45}.intel-frutas{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:12px}.intel-fruta{background:#f5faf2;border:1px solid #e1eddd;border-radius:10px;padding:10px;display:flex;gap:9px;align-items:center}.intel-fruta .em{font-size:1.7rem}.intel-fruta strong{font-size:.85rem;display:block}.intel-fruta small{font-size:.72rem;color:#63715f}.intel-sources{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.intel-sources a{font-size:.76rem;color:#256029;text-decoration:underline}.intel-table-wrap{overflow:auto;margin-top:10px}.intel-table{border-collapse:collapse;width:100%;font-size:.8rem;min-width:530px}.intel-table th,.intel-table td{padding:9px 7px;border-bottom:1px solid #edf0eb;text-align:left}.intel-table th{color:#596657;background:#f7faf5}.intel-tag{display:inline-block;padding:3px 7px;border-radius:20px;background:#f1f3ef;font-size:.7rem}.intel-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin-top:12px}.intel-form label{font-size:.73rem;color:#596657;display:grid;gap:4px}.intel-form input,.intel-form select{min-width:0;width:100%;padding:9px;border:1px solid #cbd8c7;border-radius:7px;background:#fff}.intel-btn{border:0;border-radius:8px;background:#2e7d32;color:#fff;font-weight:700;padding:10px 13px;cursor:pointer}.intel-status{font-size:.76rem;color:#667064;margin-top:8px}@media(max-width:560px){.intel-card{padding:11px}.intel-frutas{grid-template-columns:repeat(2,minmax(0,1fr))}}';
 document.head.appendChild(s);
}
function mount(){
 const grid=document.getElementById('grade-produtos');if(!grid||document.getElementById('intel-mercado'))return;
 const w=document.createElement('section');w.id='intel-mercado';w.className='intel-wrap';
 w.innerHTML='<section class="intel-card"><div class="intel-head"><div><h3 id="intel-title">🍉 Frutas da época</h3><div class="intel-muted">Calendário orientativo para o Sudeste. Safra e disponibilidade variam com clima e região.</div></div><span class="intel-tag">Atualizado ao abrir</span></div><div class="intel-frutas" id="intel-frutas"></div></section><section class="intel-card"><div class="intel-head"><div><h3>📊 Comparação com concorrentes da região</h3><div class="intel-muted">Todos os produtos do catálogo com seu preço, Concorrente 1 — Carrefour Giovanni Gronchi (Av. Alberto Augusto Alves, 50, Vila Andrade) e Concorrente 2 — Max Atacadista Morumbi (Av. Giovanni Gronchi, 5800, Vila Andrade). Só entra preço público com fonte e data; onde não houver, fica “sem preço público” — nada é inventado.</div></div><span class="intel-tag">Parque Regina / Vila Andrade</span></div><div id="intel-results" class="intel-muted">Consultando cotações…</div><div class="intel-sources"><a href="https://ceagesp.gov.br/cotacoes/" target="_blank" rel="noopener">CEAGESP · atacado</a><a href="https://infoiea.agricultura.sp.gov.br/BancoDeDados/PrecosDiarios/Atacado" target="_blank" rel="noopener">IEA · atacado diário</a><a href="https://infoiea.agricultura.sp.gov.br/nia1/precos_medios.aspx?cod_sis=2" target="_blank" rel="noopener">IEA · médias de atacado e varejo</a></div><div id="intel-manager" hidden><details style="margin-top:12px"><summary style="cursor:pointer;color:#256029;font-weight:700">＋ Registrar cotação de mercado (gerente)</summary><form id="intel-form" class="intel-form"><label>Produto<input name="produto" required placeholder="Ex.: Banana prata"></label><label>Mercado<select name="tipo"><option value="atacado">Atacado</option><option value="varejo">Varejo</option></select></label><label>Preço (R$)<input name="preco" type="number" min="0.01" step="0.01" required></label><label>Unidade<select name="unidade"><option value="kg">kg</option><option value="un">unidade</option><option value="cx">caixa</option><option value="bandeja">bandeja</option><option value="sc">saco</option></select></label><label>Fonte<select name="fonte"><option>CEAGESP</option><option>IEA</option><option>Concorrente 1 — Carrefour Giovanni Gronchi</option><option>Concorrente 2 — Max Atacadista Morumbi</option><option>Pesquisa varejo local</option><option>Outra fonte</option></select></label><label>Data da cotação<input name="data" type="date" required></label><label style="grid-column:1/-1">Observação<input name="obs" placeholder="Variedade, classificação, região ou condições"></label><button class="intel-btn" type="submit">Salvar cotação</button></form><div id="intel-form-status" class="intel-status" role="status"></div></details></div><div id="intel-data-status" class="intel-status">Nenhuma cotação cadastrada. Consulte as fontes oficiais e registre os valores para iniciar a comparação.</div></section>';
 grid.parentNode.insertBefore(w,grid);
 const month=new Date().getMonth()+1;
 document.getElementById('intel-title').textContent='🍉 Frutas da época — '+months[month-1];
 document.getElementById('intel-frutas').innerHTML=(seasonal[month]||[]).map(f=>'<div class="intel-fruta"><span class="em">'+f[0]+'</span><div><strong>'+f[1]+'</strong><small>'+f[2]+'</small></div></div>').join('');
}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const datePt=s=>s?new Date(s+'T12:00:00').toLocaleDateString('pt-BR'):'—';
async function load(){
 const out=document.getElementById('intel-results'),sb=window.pdvAuth?.supabase;if(!out)return;
 if(!sb){out.textContent='Aguardando autenticação.';return;}
 const {data,error}=await sb.from('pdv_precos_referencia').select('produto_nome,tipo_mercado,preco,unidade,fonte,data_referencia,observacao').order('data_referencia',{ascending:false}).limit(2000);
 if(error){out.textContent='Não foi possível consultar as cotações. Confira a migração e as permissões do banco.';return;}
 const refs=data||[],status=document.getElementById('intel-data-status');
 if(status)status.textContent=refs.length?'Cotação mais recente: '+datePt(refs[0].data_referencia)+'. Confira sempre variedade, qualidade, unidade e região.':'Nenhuma cotação cadastrada. Consulte as fontes oficiais e registre os valores para iniciar a comparação.';
 const products=typeof produtos!=='undefined' && Array.isArray(produtos)?produtos:[];
 const latestRef=(p,prefix)=>refs.find(r=>norm(r.produto_nome)===norm(p.nome)&&String(r.unidade).toLowerCase()===String(p.unidade||'kg').toLowerCase()&&String(r.fonte||'').startsWith(prefix));
 const cell=(r,p)=>r?money(r.preco)+'/'+esc(r.unidade)+'<br><span class="intel-muted">'+datePt(r.data_referencia)+' · '+esc(r.observacao||r.fonte)+'</span>':'<span class="intel-muted">sem preço público</span>';
 const diff=(r,p)=>r&&Number(p.preco)>0?((Number(p.preco)/Number(r.preco)-1)*100).toFixed(1).replace('.',',')+'%':'—';
 const median=a=>{a=a.filter(x=>Number(x)>0).map(Number).sort((x,y)=>x-y);if(!a.length)return 0;const m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
 const round99=v=>Math.max(0.99,Math.ceil(v)-0.01);
 const firstToken=n=>norm(n).split(' ')[0];
 const suggestion=(p,r1,r2)=>{
  if(r1&&r2)return{valor:Math.round(((Number(r1.preco)+Number(r2.preco))/2)*100)/100,base:'média dos 2 concorrentes',tipo:'media2'};
  if(r1||r2)return{valor:Number((r1||r2).preco),base:'preço do '+(r1?'Concorrente 1':'Concorrente 2'),tipo:'um'};
  const sim=products.filter(x=>x!==p&&Number(x.preco)>0&&x.unidade===p.unidade&&firstToken(x.nome)===firstToken(p.nome)).map(x=>x.preco);
  if(sim.length)return{valor:round99(median(sim)),base:'estimativa por produto similar ('+p.categoria+') — não é preço real',tipo:'estimativa'};
  const catComp=refs.filter(r=>String(r.fonte||'').startsWith('Concorrente')&&String(r.unidade).toLowerCase()===String(p.unidade).toLowerCase()&&products.some(x=>norm(x.nome)===norm(r.produto_nome)&&x.categoria===p.categoria)).map(r=>r.preco);
  if(catComp.length)return{valor:round99(median(catComp)),base:'estimativa pela mediana dos concorrentes na categoria '+p.categoria+' — não é preço real',tipo:'estimativa'};
  const catOwn=products.filter(x=>Number(x.preco)>0&&x.categoria===p.categoria&&x.unidade===p.unidade).map(x=>x.preco);
  if(catOwn.length)return{valor:round99(median(catOwn)),base:'estimativa pela mediana da categoria '+p.categoria+' na sua loja — não é preço real',tipo:'estimativa'};
  const catAny=products.filter(x=>Number(x.preco)>0&&x.categoria===p.categoria).map(x=>x.preco);
  if(catAny.length)return{valor:round99(median(catAny)),base:'estimativa pela categoria '+p.categoria+' — não é preço real',tipo:'estimativa'};
  const all=products.filter(x=>Number(x.preco)>0).map(x=>x.preco);
  return{valor:round99(median(all)||9.99),base:'estimativa geral do catálogo — não é preço real',tipo:'estimativa'};
 };
 const isManager=window.pdvAuth?.papel==='gerente';
 let c1=0,c2=0,semPreco=0,baseCount={media2:0,um:0,estimativa:0};const sugestoes={};
 const rows=products.slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')).map(p=>{
  const r1=latestRef(p,'Concorrente 1'),r2=latestRef(p,'Concorrente 2');if(r1)c1++;if(r2)c2++;
  const sem=!(Number(p.preco)>0);const sug=suggestion(p,r1,r2);if(sem){semPreco++;baseCount[sug.tipo]++;sugestoes[p.id]={produto:p,valor:sug.valor,base:sug.base};}
  const sugCell=sem?'<strong style="color:#b26a00">'+money(sug.valor)+'/'+esc(p.unidade)+'</strong><br><span class="intel-muted">💡 sugerido: '+esc(sug.base)+'</span>'+(isManager?'<br><label style="font-size:.75rem"><input type="checkbox" class="intel-sug-check" value="'+p.id+'" checked> selecionar</label> <button type="button" class="intel-btn intel-aplicar-um" data-id="'+p.id+'" style="padding:5px 9px;font-size:.75rem">Aplicar sugerido</button>':''):'<span class="intel-muted">— já tem preço</span>';
  return '<tr data-busca="'+esc(norm(p.nome+' '+p.categoria))+'"><td><strong>'+esc(p.nome)+'</strong><br><span class="intel-muted">'+esc(p.categoria)+' · /'+esc(p.unidade)+'</span></td><td>'+(Number(p.preco)>0?money(p.preco):'<span style="color:#c62828;font-weight:700">sem preço</span>')+'</td><td>'+cell(r1,p)+'</td><td>'+cell(r2,p)+'</td><td>'+diff(r1,p)+' / '+diff(r2,p)+'</td><td>'+sugCell+'</td></tr>';
 });
 out.innerHTML='<p style="margin:10px 0"><strong>Cobertura real:</strong> Concorrente 1 com preço em '+c1+' de '+products.length+' produtos · Concorrente 2 com preço em '+c2+' de '+products.length+'.</p><p style="margin:10px 0;background:#fff8e1;border:1px solid #ffe082;border-radius:8px;padding:10px"><strong>💡 Preço sugerido para os '+semPreco+' sem preço — nenhum fica sem sugestão:</strong> '+baseCount.media2+' pela média dos 2 concorrentes · '+baseCount.um+' pelo único concorrente com preço · '+baseCount.estimativa+' por estimativa de categoria/similar. <strong>Sugerido não é preço real confirmado</strong> — confira antes de aplicar.'+(isManager&&semPreco?' <button type="button" id="intel-aplicar-lote" class="intel-btn" style="margin-top:8px">✅ Aplicar selecionados em lote</button> <span id="intel-lote-status" class="intel-status"></span>':'')+'</p><input id="intel-busca" type="search" placeholder="Buscar produto na comparação…" style="width:100%;padding:10px;border:1px solid #cbd8c7;border-radius:8px;margin-bottom:8px"><div class="intel-table-wrap" style="max-height:560px"><table class="intel-table"><thead><tr><th>Produto</th><th>Seu preço</th><th>Concorrente 1<br>Carrefour Giovanni Gronchi</th><th>Concorrente 2<br>Max Atacadista Morumbi</th><th>Diferença seu preço<br><span class="intel-muted">C1 / C2</span></th><th>Preço sugerido<br><span class="intel-muted">só p/ sem preço · confirmar</span></th></tr></thead><tbody id="intel-tbody">'+rows.join('')+'</tbody></table></div><p class="intel-muted" style="margin-top:8px">Preço online/encarte pode diferir do preço na loja física e muda sem aviso. Confira variedade, unidade e data antes de alterar seu preço. Preço sugerido só vira preço da loja quando o gerente tocar em Aplicar.</p>';
 const busca=document.getElementById('intel-busca');
 if(busca)busca.addEventListener('input',()=>{const q=norm(busca.value);document.querySelectorAll('#intel-tbody tr').forEach(tr=>tr.style.display=!q||tr.dataset.busca.includes(q)?'':'none');});
 const aplicar=async(ids,btn,statusEl)=>{
  if(!ids.length){alert('Nenhum produto selecionado.');return;}
  if(!confirm('Aplicar o preço sugerido em '+ids.length+' produto(s)? Sugerido por estimativa não é preço real confirmado. Depois você pode corrigir produto a produto.'))return;
  if(btn)btn.disabled=true;let ok=0,falhas=[];
  for(const id of ids){const s=sugestoes[id];if(!s)continue;if(statusEl)statusEl.textContent='Aplicando '+(ok+falhas.length+1)+' de '+ids.length+'…';
   const {data,error}=await sb.rpc('hortifruti_update_product_price',{p_product_id:Number(id),p_preco:s.valor,p_custo:null});
   if(error)falhas.push(s.produto.nome+': '+error.message);else{ok++;s.produto.preco=Number(data?.preco||s.valor);}}
  if(typeof salvarDados==='function')salvarDados('produtos',products);
  if(typeof renderProdutos==='function')renderProdutos();
  alert(ok+' preço(s) sugerido(s) aplicado(s).'+(falhas.length?'\nFalhas: '+falhas.join('; '):''));
  await load();
 };
 document.querySelectorAll('.intel-aplicar-um').forEach(b=>b.addEventListener('click',()=>aplicar([b.dataset.id],b,null)));
 const lote=document.getElementById('intel-aplicar-lote');
 if(lote)lote.addEventListener('click',()=>aplicar([...document.querySelectorAll('.intel-sug-check:checked')].map(x=>x.value),lote,document.getElementById('intel-lote-status')));
 const manager=document.getElementById('intel-manager');if(manager&&window.pdvAuth?.papel==='gerente')manager.hidden=false;
 const form=document.getElementById('intel-form');
 if(form&&!form.dataset.bound){
  form.dataset.bound='1';form.elements.data.value=new Date().toISOString().slice(0,10);
  form.addEventListener('submit',async e=>{
   e.preventDefault();const f=e.currentTarget,b=f.querySelector('button'),msg=document.getElementById('intel-form-status'),price=Number(f.elements.preco.value);
   if(!f.elements.produto.value.trim()||!Number.isFinite(price)||price<=0){msg.textContent='Informe produto e preço válido.';return;}
   b.disabled=true;msg.textContent='Salvando…';
   const {error:saveError}=await sb.from('pdv_precos_referencia').insert({produto_nome:f.elements.produto.value.trim(),tipo_mercado:f.elements.tipo.value,preco:price,unidade:f.elements.unidade.value,fonte:f.elements.fonte.value,data_referencia:f.elements.data.value,observacao:f.elements.obs.value.trim()||null,criado_por:window.pdvAuth?.user?.id||null});
   b.disabled=false;if(saveError){msg.textContent='Falha ao salvar. Somente gerente pode cadastrar cotações.';return;}
   f.reset();f.elements.data.value=new Date().toISOString().slice(0,10);msg.textContent='Cotação registrada.';await load();
  });
 }
}
function start(){style();mount();if(window.pdvAuth?.supabase)load();}
document.addEventListener('pdv-auth-ready',start);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();