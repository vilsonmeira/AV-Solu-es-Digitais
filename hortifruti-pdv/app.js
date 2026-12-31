// ===== FUNÇÕES DE SEGURANÇA =====
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
}
function numeroValido(value, minimo = 0) {
    const n = Number(value);
    return Number.isFinite(n) && n >= minimo ? n : null;
}

// ===== FUNÇÕES DE SEGURANÇA PARA SALVAR/CARREGAR DADOS =====
function salvarDados(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
        return true;
    } catch (e) {
        alert('⚠️ Não foi possível salvar! Desative o modo privado do navegador.');
        return false;
    }
}

function carregarDados(chave, padrao) {
    try {
        const dados = localStorage.getItem(chave);
        return dados ? JSON.parse(dados) : padrao;
    } catch (e) {
        console.error('Erro ao carregar dados:', e);
        return padrao;
    }
}

function mesmaData(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
}

// ===== DADOS INICIAIS =====
const produtosPadrao = window.CATALOGO_PRODUTOS || [];
let produtos = window.mesclarCatalogoProdutos(carregarDados('produtos', produtosPadrao));
salvarDados('produtos', produtos);
let historicoVendas = carregarDados('historicoVendas', []);
let cfg = carregarDados('configuracoes', {nome:'Hortifruti',cnpj:'',tel:'',cidade:''});

let carrinho = [];
let formaPagamento = null;
let modoDemo = false;

// Produtos de exemplo do MODO DEMONSTRAÇÃO: só existem nesta tela,
// nunca são gravados no aparelho nem na nuvem da loja.
const produtosDemo = [
    {id:900001,codigo:'DEMO-01',nome:'Banana prata (exemplo)',preco:6.99,unidade:'kg',categoria:'frutas',emoji:'🍌',estoque:50,minimo:5},
    {id:900002,codigo:'DEMO-02',nome:'Maçã gala (exemplo)',preco:12.99,unidade:'kg',categoria:'frutas',emoji:'🍎',estoque:40,minimo:5},
    {id:900003,codigo:'DEMO-03',nome:'Melancia (exemplo)',preco:4.99,unidade:'kg',categoria:'frutas',emoji:'🍉',estoque:30,minimo:3},
    {id:900004,codigo:'DEMO-04',nome:'Abacaxi (exemplo)',preco:9.99,unidade:'un',categoria:'frutas',emoji:'🍍',estoque:25,minimo:3},
    {id:900005,codigo:'DEMO-05',nome:'Tomate (exemplo)',preco:8.99,unidade:'kg',categoria:'legumes',emoji:'🍅',estoque:45,minimo:5},
    {id:900006,codigo:'DEMO-06',nome:'Cenoura (exemplo)',preco:7.49,unidade:'kg',categoria:'legumes',emoji:'🥕',estoque:35,minimo:5},
    {id:900007,codigo:'DEMO-07',nome:'Batata (exemplo)',preco:5.99,unidade:'kg',categoria:'legumes',emoji:'🥔',estoque:60,minimo:10},
    {id:900008,codigo:'DEMO-08',nome:'Alface (exemplo)',preco:3.99,unidade:'un',categoria:'verduras',emoji:'🥬',estoque:30,minimo:5},
    {id:900009,codigo:'DEMO-09',nome:'Couve (exemplo)',preco:3.49,unidade:'un',categoria:'verduras',emoji:'🥦',estoque:30,minimo:5},
    {id:900010,codigo:'DEMO-10',nome:'Cebola (exemplo)',preco:6.49,unidade:'kg',categoria:'temperos',emoji:'🧅',estoque:40,minimo:5},
    {id:900011,codigo:'DEMO-11',nome:'Alho (exemplo)',preco:24.99,unidade:'kg',categoria:'temperos',emoji:'🧄',estoque:15,minimo:2},
    {id:900012,codigo:'DEMO-12',nome:'Suco de laranja 1L (exemplo)',preco:11.99,unidade:'un',categoria:'bebidas',emoji:'🧃',estoque:20,minimo:3}
];
window.addEventListener('pdv-demo-ready', () => {
    modoDemo = true;
    produtos = produtosDemo.map(p => ({...p}));
    carrinho = [];
    document.querySelectorAll('.navegacao, .importar-planilha, #painel-cliente-pdv, #intel-mercado')
        .forEach(el => { el.style.display = 'none'; });
    renderProdutos();
    atualizarCarrinho();
});
let produtoParaPesar = null;
window.obterCarrinhoPDV = () => carrinho;
window.resumoCarrinhoPDV = () => calcularResumoCarrinho();

// ===== SALVAR =====
function salvarTudo() {
    let produtosAntigos, vendasAntigas;
    try {
        produtosAntigos = localStorage.getItem('produtos');
        vendasAntigas = localStorage.getItem('historicoVendas');
        localStorage.setItem('produtos', JSON.stringify(produtos));
        localStorage.setItem('historicoVendas', JSON.stringify(historicoVendas));
        return true;
    } catch (e) {
        try {
            if (produtosAntigos == null) localStorage.removeItem('produtos');
            else localStorage.setItem('produtos', produtosAntigos);
            if (vendasAntigas == null) localStorage.removeItem('historicoVendas');
            else localStorage.setItem('historicoVendas', vendasAntigas);
        } catch (rollbackError) {
            console.error('Falha ao reverter gravação local:', rollbackError);
        }
        console.error('Não foi possível salvar os dados do PDV:', e);
        return false;
    }
}


// ===== NUVEM (Supabase): produtos, estoque e vendas =====
let nuvemPronta=false;
async function sincronizarNuvem(){
  if(modoDemo)return; // demonstração nunca lê nem grava na nuvem
  const sb=window.pdvAuth?.supabase; if(!sb)return;
  try{
    const {data,error}=await sb.from('hortifruti_products').select('*').eq('active',true).order('nome');
    if(error)throw error;
    if(data&&data.length){
      produtos=data.map(p=>({id:Number(p.id),codigo:p.codigo,codigo_barras:p.codigo_barras||'',nome:p.nome,preco:Number(p.preco),custo:Number(p.custo||0),validade:p.validade||null,fornecedor:p.fornecedor||'',unidade:p.unidade,categoria:p.categoria,emoji:p.emoji,estoque:Number(p.estoque),minimo:Number(p.minimo)}));
      salvarDados('produtos',produtos); renderProdutos(); window.HortiGestao?.atualizarBanner();
    }
    const {data:vendas}=await sb.from('hortifruti_sales').select('*,hortifruti_sale_items(*)').order('created_at',{ascending:false}).limit(200);
    if(vendas) { historicoVendas=vendas.map(v=>({id:v.id,numero:v.numero,data:v.created_at,total:Number(v.total),subtotal:Number(v.subtotal),desconto:Number(v.desconto),formaPagamento:v.forma_pagamento,cupomTexto:v.cupom_texto||'',cancelada:!!v.cancelada,itens:(v.hortifruti_sale_items||[]).map(i=>({produtoId:i.product_id,nome:i.nome,quantidade:Number(i.quantidade),preco:Number(i.preco)}))})); salvarDados('historicoVendas',historicoVendas); }
    nuvemPronta=true;
    // envia vendas pendentes feitas offline
    const pendentes=carregarDados('vendasPendentesNuvem',[]);
    if(pendentes.length){
      const restantes=[];
      for(const pend of pendentes){
        const {error:e2}=await sb.rpc('hortifruti_register_sale',pend);
        if(e2)restantes.push(pend);
      }
      salvarDados('vendasPendentesNuvem',restantes);
      if(restantes.length)alert('⚠️ '+restantes.length+' venda(s) offline ainda não sincronizaram (estoque pode ter mudado). Confira na Gestão.');
      else await sincronizarNuvem();
    }
  }catch(e){ console.warn('Nuvem indisponível, usando dados locais:',e); }
}
window.addEventListener('pdv-auth-ready',()=>sincronizarNuvem());

// ===== RENDERIZAR PRODUTOS =====
function renderProdutos(filtro='', categoria='todos') {
    const grade = document.getElementById('grade-produtos');
    let lista = [...produtos];
    
    if(categoria !== 'todos') {
        lista = lista.filter(p => p.categoria === categoria);
    }
    if(filtro) {
        lista = lista.filter(p => 
            p.nome.toLowerCase().includes(filtro.toLowerCase()) ||
            p.codigo.includes(filtro)
        );
    }

    const hoje=new Date(); hoje.setHours(0,0,0,0);
    grade.innerHTML = lista.map(p => {
        const semPreco=!(Number(p.preco)>0);
        const negativo=Number(p.estoque||0)<0;
        const baixo=!negativo&&Number(p.estoque||0)<=Number(p.minimo||0);
        const venc=p.validade?new Date(p.validade+'T12:00:00'):null;
        const selo=semPreco?'':(venc&&venc<hoje?'<span class="selo-alerta selo-validade">⚠️ vencido</span>'
          :(baixo&&!negativo?'<span class="selo-alerta selo-estoque">estoque '+escapeHTML(p.estoque??0)+'</span>':''));
        return `
        <div class="cartao-produto" data-id="${Number(p.id)}">
            <div class="emoji">${escapeHTML(p.emoji)}</div>
            <div class="nome">${escapeHTML(p.nome)}</div>
            ${semPreco?'<button type="button" class="btn-sem-preco" data-sem-preco="'+Number(p.id)+'">⚠️ SEM PREÇO — atualizar</button>'
              :`<div class="preco">R$ ${Number(p.preco).toFixed(2)}</div><div class="unid">/${escapeHTML(p.unidade)}</div>`}
            ${selo}
        </div>`;
    }).join('');

    document.querySelectorAll('.cartao-produto').forEach(card => {
        card.addEventListener('click', () => adicionarAoCarrinho(Number(card.dataset.id)));
    });
}

// ===== ADICIONAR AO CARRINHO =====
function adicionarAoCarrinho(id) {
    const produto = produtos.find(p => Number(p.id) === Number(id));
    if(!produto) return alert('Produto não encontrado!');
    if (!Number.isFinite(Number(produto.preco)) || Number(produto.preco) <= 0) { window.HortiGestao?.abrirSemPreco(); return; }

    if(produto.unidade === 'kg') {
        produtoParaPesar = produto;
        document.getElementById('area-peso').style.display = 'flex';
        document.getElementById('peso-input').value = '';
        document.getElementById('peso-input').focus();
    } else {
        const qtdePainel = Math.max(1, parseInt(document.getElementById('campo-qtde')?.value) || 1);
        carrinho.push({
            id: Date.now(),
            produtoId: produto.id,
            nome: produto.nome,
            emoji: produto.emoji,
            preco: produto.preco,
            quantidade: qtdePainel,
            unidade: produto.unidade
        });
        const campoQtde = document.getElementById('campo-qtde'); if (campoQtde) campoQtde.value = 1;
        atualizarCarrinho();
    }
}

// ===== APLICAR PESO =====
document.getElementById('btn-aplicar-peso').addEventListener('click', () => {
    const peso = parseFloat(document.getElementById('peso-input').value);
    if(!produtoParaPesar) return;
    if(isNaN(peso) || peso <= 0) return alert('Digite um peso válido!');

    carrinho.push({
        id: Date.now(),
        produtoId: produtoParaPesar.id,
        nome: produtoParaPesar.nome,
        emoji: produtoParaPesar.emoji,
        preco: produtoParaPesar.preco,
        quantidade: peso,
        unidade: 'kg'
    });

    produtoParaPesar = null;
    document.getElementById('area-peso').style.display = 'none';
    document.getElementById('peso-input').value = '';
    atualizarCarrinho();
});

// ===== ATUALIZAR CARRINHO =====
function calcularResumoCarrinho() {
    const subtotal = carrinho.reduce((s,i) => s + (Number(i.preco) * Number(i.quantidade)), 0);
    const quantidades = new Map();
    carrinho.forEach(item => quantidades.set(String(item.produtoId), (quantidades.get(String(item.produtoId)) || 0) + Number(item.quantidade)));
    let desconto = 0;
    const descontosPorItem = carrinho.map(item => {
        const produto = produtos.find(p => String(p.id) === String(item.produtoId));
        const limite = Number(produto?.quantidadeMinimaDesconto) || 0;
        const percentual = Number(produto?.descontoPercentual) || 0;
        const atingiu = limite > 0 && percentual > 0 && (quantidades.get(String(item.produtoId)) || 0) >= limite;
        const valor = atingiu ? Number(item.preco) * Number(item.quantidade) * percentual / 100 : 0;
        desconto += valor;
        return valor;
    });
    return {subtotal, desconto, total: Math.max(0, subtotal - desconto), descontosPorItem, quantidades};
}

function avisosEstoqueNegativo() {
    const agrupado=new Map();
    carrinho.forEach(i=>agrupado.set(String(i.produtoId),(agrupado.get(String(i.produtoId))||0)+Number(i.quantidade)));
    return [...agrupado].map(([pid,qtd])=>{
        const p=produtos.find(x=>String(x.id)===pid);
        if(!p) return null;
        const antes=Number(p.estoque||0), depois=antes-qtd;
        return depois<0?{produto:p,quantidade:qtd,antes,depois,deficit:Math.abs(depois)}:null;
    }).filter(Boolean);
}
function htmlAvisoEstoqueNegativo() { return ''; }
function atualizarCarrinho() {
    const lista = document.getElementById('lista-itens');
    document.getElementById('qtd-itens').textContent = `(${carrinho.length})`;
    if(carrinho.length === 0) {
        lista.innerHTML = '<p class="vazio">Nenhum produto adicionado</p>';
        document.getElementById('subtotal').textContent = 'R$ 0,00';
        document.getElementById('desconto-valor').textContent = 'R$ 0,00';
        document.getElementById('total').textContent = 'R$ 0,00';
        limparSelecaoPagamento();
        atualizarSugestoes();
        window.atualizarComprovanteAoVivo?.();
        return;
    }
    const resumo = calcularResumoCarrinho();
    lista.innerHTML = htmlAvisoEstoqueNegativo() + carrinho.map((item, index) => {
        const bruto = Number(item.preco) * Number(item.quantidade);
        const desc = resumo.descontosPorItem[index];
        const liquido = bruto - desc;
        return `<div class="item-carrinho">
          <div><span>${escapeHTML(item.emoji)}</span><div>
            <div>${escapeHTML(item.nome)}</div>
            ${desc > 0 ? `<div style="font-size:0.78rem;color:#2e7d32;">Desconto: -R$ ${desc.toFixed(2)}</div>` : ''}
          </div></div>
          <div class="item-qtde">
            <button type="button" class="item-menos" data-id="${Number(item.id)}" aria-label="Diminuir">−</button>
            <span>${item.unidade === 'kg' ? Number(item.quantidade).toFixed(3) : Number(item.quantidade)} ${escapeHTML(item.unidade)}</span>
            <button type="button" class="item-mais" data-id="${Number(item.id)}" aria-label="Aumentar">+</button>
          </div>
          <div>R$ ${Number(item.preco).toFixed(2)}</div>
          <div style="text-align:right;"><div style="font-weight:bold;">R$ ${liquido.toFixed(2)}</div>
            <button type="button" class="remover-item" data-id="${Number(item.id)}" aria-label="Remover ${escapeHTML(item.nome)}" style="background:none;border:none;color:red;cursor:pointer;padding:2px;">✕</button>
          </div>
        </div>`;
    }).join('');
    lista.querySelectorAll('.remover-item').forEach(btn => btn.addEventListener('click', () => removerItem(Number(btn.dataset.id))));
    lista.querySelectorAll('.item-mais').forEach(btn => btn.addEventListener('click', () => alterarQtdeItem(Number(btn.dataset.id), 1)));
    lista.querySelectorAll('.item-menos').forEach(btn => btn.addEventListener('click', () => alterarQtdeItem(Number(btn.dataset.id), -1)));
    atualizarTroco();
    document.getElementById('subtotal').textContent = `R$ ${resumo.subtotal.toFixed(2)}`;
    document.getElementById('desconto-valor').textContent = `-R$ ${resumo.desconto.toFixed(2)}`;
    document.getElementById('total').textContent = `R$ ${resumo.total.toFixed(2)}`;
    atualizarSugestoes();
    window.atualizarComprovanteAoVivo?.();
}

function obterSugestoesAtuais() {
    const idsNoCarrinho = new Set(carrinho.map(item => String(item.produtoId)));
    const classes = new Set(carrinho.map(item => produtos.find(p => String(p.id) === String(item.produtoId))?.vitaminaClasse).filter(Boolean));
    const buscaDiabetes = carrinho.some(item => Boolean(produtos.find(p => String(p.id) === String(item.produtoId))?.opcaoDiabetes));
    return produtos.map(produto => {
        if (idsNoCarrinho.has(String(produto.id)) || Number(produto.preco) < 0) return null;
        const motivos = [];
        if (produto.vitaminaClasse && classes.has(produto.vitaminaClasse)) motivos.push('Mesma classe: vitamina ' + (produto.vitaminaClasse === 'folato' ? 'B9 (folato)' : produto.vitaminaClasse));
        if (buscaDiabetes && produto.opcaoDiabetes) motivos.push('Opção cadastrada na categoria de produtos para pessoas com diabetes');
        return motivos.length ? {produto, motivo: motivos.join(' • ')} : null;
    }).filter(Boolean).slice(0, 4).map(({produto, motivo}) => ({
        nome: String(produto.nome || '').slice(0, 100),
        emoji: String(produto.emoji || '🥬').slice(0, 8),
        preco: Number(produto.preco) || 0,
        unidade: String(produto.unidade || 'un').slice(0, 10),
        motivo: String(motivo).slice(0, 180)
    }));
}
window.obterSugestoesPDV = obterSugestoesAtuais;

function atualizarSugestoes() {
    const painel = document.getElementById('painel-sugestoes');
    if (!painel) return;
    const recomendacoes = obterSugestoesAtuais();
    if (!carrinho.length || !recomendacoes.length) { painel.hidden = true; painel.innerHTML = ''; return; }
    painel.hidden = false;
    painel.innerHTML = '<h4>💡 Sugestões para oferecer</h4><p class="sugestoes-aviso">Sugestões baseadas nas classificações cadastradas. Confira rótulos e necessidades individuais.</p>' +
      recomendacoes.map(s => `<div class="sugestao-produto"><div><strong>${escapeHTML(s.emoji)} ${escapeHTML(s.nome)}</strong><small>${escapeHTML(s.motivo)}</small><span>R$ ${s.preco.toFixed(2)} / ${escapeHTML(s.unidade)}</span></div><button type="button" class="btn-sugestao" data-produto-nome="${escapeHTML(s.nome)}">Adicionar pelo caixa</button></div>`).join('');
    painel.querySelectorAll('.btn-sugestao').forEach(btn => btn.addEventListener('click', () => {
        const p = produtos.find(x => x.nome === btn.dataset.produtoNome);
        if (p) adicionarAoCarrinho(Number(p.id));
    }));
}

function limparSelecaoPagamento() {
    formaPagamento = null;
    document.querySelectorAll('.btn-pag').forEach(b => {
        b.style.borderColor = '#e0e0e0';
        b.setAttribute('aria-pressed', 'false');
    });
}

function alterarQtdeItem(id, delta) {
    const item = carrinho.find(i => i.id === id);
    if (!item) return;
    const passo = item.unidade === 'kg' ? 0.1 : 1;
    item.quantidade = Math.round((Number(item.quantidade) + delta * passo) * 1000) / 1000;
    if (item.quantidade <= 0) carrinho = carrinho.filter(i => i.id !== id);
    atualizarCarrinho();
}
function atualizarTroco() {
    const recebido = parseFloat(document.getElementById('valor-recebido')?.value) || 0;
    const total = calcularResumoCarrinho().total;
    const el = document.getElementById('troco-valor');
    if (el) el.textContent = 'R$ ' + Math.max(0, recebido - total).toFixed(2);
}
function removerItem(id) {
    carrinho = carrinho.filter(i => i.id !== id);
    atualizarCarrinho();
}

// ===== PAGAMENTO =====
document.querySelectorAll('.btn-pag').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-pag').forEach(b => {
            b.style.borderColor = '#e0e0e0';
            b.setAttribute('aria-pressed', 'false');
        });
        btn.style.borderColor = '#2e7d32';
        btn.setAttribute('aria-pressed', 'true');
        formaPagamento = btn.dataset.pag;
    });
});

// ===== FINALIZAR VENDA =====
document.getElementById('btn-finalizar').addEventListener('click', async () => {
    if (carrinho.length === 0) return alert('Carrinho vazio!');
    if (!formaPagamento) return alert('Selecione a forma de pagamento!');

    // Estoque agrupado por produto. Decisão do Vilson: falta de estoque NÃO
    // bloqueia a venda; o saldo pode ficar negativo para acertar depois.
    const agrupado=new Map();
    carrinho.forEach(i=>agrupado.set(String(i.produtoId),(agrupado.get(String(i.produtoId))||0)+Number(i.quantidade)));
    const avisosNegativo=avisosEstoqueNegativo();
    for (const item of carrinho) {
        const p = produtos.find(x => Number(x.id) === Number(item.produtoId));
        const quantidade = numeroValido(item.quantidade, Number.MIN_VALUE);
        const preco = numeroValido(item.preco, 0);
        if (!p || quantidade === null || preco === null) {
            return alert('Venda não finalizada: produto, preço ou quantidade inválido.');
        }
    }

    const resumo = calcularResumoCarrinho();
    const subtotal = resumo.subtotal;
    if (!Number.isFinite(subtotal) || subtotal <= 0 || !Number.isFinite(resumo.total)) return alert('Total da venda inválido.');

    if (modoDemo) {
        // Venda simulada: baixa só o estoque de exemplo nesta tela.
        // Nada é gravado no aparelho nem na nuvem.
        agrupado.forEach((qtd, pid) => { const p = produtos.find(x => String(x.id) === pid); if (p) p.estoque = Number(p.estoque || 0) - qtd; });
        const totalDemo = resumo.total;
        const vendaDemo = { numero: 'SIMULADA', data: new Date().toISOString(),
            cliente: { nome: document.getElementById('cliente-nome')?.value || '', telefone: document.getElementById('cliente-telefone')?.value || '' },
            itens: carrinho.map((item, index) => ({ ...item, descontoValor: resumo.descontosPorItem[index] })),
            subtotal, desconto: resumo.desconto, total: resumo.total, formaPagamento,
            recebido: parseFloat(document.getElementById('valor-recebido')?.value) || 0 };
        carrinho = [];
        limparSelecaoPagamento();
        atualizarCarrinho();
        renderProdutos();
        alert('🧪 VENDA SIMULADA (demonstração)\nTotal: R$ ' + totalDemo.toFixed(2) +
            '\nNenhuma venda foi gravada e nenhum estoque real foi baixado.');
        if ((window.destinoCupomPDV?.() || 'whatsapp') !== 'impressora') window.mostrarCupomWhatsApp?.(vendaDemo, window.obterUrlReciboAoVivo?.() || '');
        return;
    }

    const destinoCupom = window.destinoCupomPDV?.() || 'whatsapp';
    const janelaCupom = null; // impressão por iframe/Bluetooth, sem janela em branco
    try { await window.prepararComprovanteAntesFinalizar?.(); } catch (e) { if (janelaCupom && !janelaCupom.closed) janelaCupom.close(); return alert(e.message || 'Não foi possível preparar o comprovante online.'); }

    const vendasAntes = JSON.stringify(historicoVendas);

    const venda = {
        id: Date.now(),
        numero: historicoVendas.length + 1,
        data: new Date().toISOString(),
        cliente: {
            cpf: document.getElementById('cliente-cpf')?.value || '',
            nome: document.getElementById('cliente-nome')?.value || '',
            telefone: document.getElementById('cliente-telefone')?.value || ''
        },
        itens: carrinho.map((item, index) => ({ ...item, descontoValor: resumo.descontosPorItem[index] })),
        subtotal,
        desconto: resumo.desconto,
        total: resumo.total,
        formaPagamento,
        recebido: parseFloat(document.getElementById('valor-recebido')?.value) || 0,
        troco: Math.max(0, (parseFloat(document.getElementById('valor-recebido')?.value) || 0) - resumo.total),
        cupomTexto: gerarCupom(resumo.total, resumo)
    };
    // Registra na nuvem com baixa de estoque transacional e agrupada.
    const sbNuvem=window.pdvAuth?.supabase;
    if(sbNuvem){
      const payload={p_items:venda.itens.map(i=>({produtoId:i.produtoId,nome:i.nome,quantidade:i.quantidade,preco:i.preco,descontoValor:i.descontoValor||0})),
        p_forma_pagamento:formaPagamento,p_customer_name:venda.cliente.nome||'',p_customer_phone:venda.cliente.telefone||'',p_customer_id:window.obterClientePDVId?.()||null};
      const {data:reg,error:erroNuvem}=await sbNuvem.rpc('hortifruti_register_sale',payload);
      if(erroNuvem){
        // offline/erro de nuvem: guarda pendência explícita, sem divergir em silêncio.
        // Falta de estoque não é erro: a função aceita saldo negativo.
        const pend=carregarDados('vendasPendentesNuvem',[]);pend.push(payload);salvarDados('vendasPendentesNuvem',pend);
        alert('⚠️ Sem conexão com a nuvem: venda salva neste aparelho como PENDENTE e será sincronizada ao reconectar.');
      }else if(reg){ venda.id=reg.sale_id; venda.numero=reg.numero; sbNuvem.from('hortifruti_sales').update({cupom_texto:venda.cupomTexto}).eq('id',reg.sale_id).then(()=>{},()=>{});
        agrupado.forEach((qtd,pid)=>{const p=produtos.find(x=>String(x.id)===pid);if(p)p.estoque=Number(p.estoque||0)-qtd;});
      }
    }
    historicoVendas.push(venda);

    if (!salvarTudo()) {
        historicoVendas = JSON.parse(vendasAntes);
        if (janelaCupom && !janelaCupom.closed) janelaCupom.close();
        return alert('Venda não registrada: falha ao salvar os dados. O carrinho foi mantido. Verifique o armazenamento e tente novamente.');
    }

    const urlReciboAoVivo = window.obterUrlReciboAoVivo?.() || '';
    try { await window.finalizarComprovanteAoVivo?.(); } catch (e) { console.warn('Não foi possível encerrar o comprovante online:', e); }

    if (destinoCupom !== 'whatsapp') {
        if (typeof window.printarCupom === 'function') {
            window.printarCupom(venda.cupomTexto, janelaCupom);
        } else {
            alert('Venda salva, mas o módulo de impressão não carregou. Atualize a página e reimprima pelo histórico.');
        }
    }
    if (destinoCupom !== 'impressora') {
        // A "impressora" é o WhatsApp do cliente: modal com cupom pronto p/ wa.me.
        window.mostrarCupomWhatsApp?.(venda, urlReciboAoVivo);
    }

    carrinho = [];
    limparSelecaoPagamento();
    atualizarCarrinho();
    renderProdutos();
});
// ===== GERAR CUPOM =====
function gerarCupom(total, resumo = calcularResumoCarrinho()) {
    const data = new Date().toLocaleString('pt-BR');
    return `
${cfg.nome.toUpperCase()}
${cfg.cnpj ? 'CNPJ: ' + cfg.cnpj : ''}
${cfg.cidade ? cfg.cidade : ''}
--------------------------------
DATA: ${data}
VENDA Nº: ${historicoVendas.length + 1}
--------------------------------
ITENS:
${carrinho.map((i,index) => {
  const bruto = Number(i.preco) * Number(i.quantidade);
  const desc = resumo.descontosPorItem[index] || 0;
  return `${i.emoji} ${i.nome}
  ${i.quantidade.toFixed(3)} ${i.unidade} x ${Number(i.preco).toFixed(2)}
  ${desc > 0 ? 'Desconto: -R$ ' + desc.toFixed(2) + '\\n  ' : ''}R$ ${(bruto-desc).toFixed(2)}`;
}).join('\n')}
--------------------------------
SUBTOTAL.......: R$ ${resumo.subtotal.toFixed(2)}
DESCONTO.......: R$ ${resumo.desconto.toFixed(2)}
TOTAL..........: R$ ${total.toFixed(2)}
--------------------------------
${(() => { const nome = document.getElementById('cliente-nome')?.value?.trim(); const cpf = document.getElementById('cliente-cpf')?.value?.trim(); return nome || cpf ? `CLIENTE: ${nome || 'Não informado'}${cpf ? '\nCPF: ' + cpf : ''}\n--------------------------------\n` : ''; })()}${(() => { const rec = parseFloat(document.getElementById('valor-recebido')?.value) || 0; return rec > 0 ? 'RECEBIDO.......: R$ ' + rec.toFixed(2) + '\nTROCO..........: R$ ' + Math.max(0, rec - total).toFixed(2) + '\n' : ''; })()}PAGAMENTO: ${({ dinheiro: 'DINHEIRO', alimentacao: 'ALIMENTAÇÃO', pix: 'PIX', cartao_debito: 'CARTÃO DE DÉBITO', cartao_credito: 'CARTÃO DE CRÉDITO', crediario: 'CREDIÁRIO' }[formaPagamento] || formaPagamento.toUpperCase())}
--------------------------------
OBRIGADO! VOLTE SEMPRE!
    `.trim();
}
// ===== CANCELAR =====
document.getElementById('btn-cancelar').addEventListener('click', () => {
    if(carrinho.length > 0 && !confirm('Limpar carrinho?')) return;
    carrinho = [];
    formaPagamento = null;
    produtoParaPesar = null;
    document.getElementById('area-peso').style.display = 'none';
    document.querySelectorAll('.btn-pag').forEach(b => b.style.borderColor = '#e0e0e0');
    atualizarCarrinho();
});

// ===== BUSCA E CATEGORIAS =====
document.getElementById('campo-busca').addEventListener('input', e => {
    const cat = document.querySelector('.cat-ativo')?.dataset.cat || 'todos';
    renderProdutos(e.target.value, cat);
});

document.querySelectorAll('#categorias button').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#categorias button').forEach(b => b.classList.remove('cat-ativo'));
        btn.classList.add('cat-ativo');
        renderProdutos(document.getElementById('campo-busca').value, btn.dataset.cat);
    });
});

// ===== ATALHOS =====
document.addEventListener('keydown', e => {
    if(e.key === 'F2') { e.preventDefault(); document.getElementById('campo-busca').focus(); }
    if(e.key === 'F9') { e.preventDefault(); if(!modoDemo) window.location.href = 'gestao.html'; }
    if(e.key === 'F12') { e.preventDefault(); document.getElementById('btn-finalizar').click(); }
    if(e.key === 'Escape') { 
        if(produtoParaPesar) { produtoParaPesar = null; document.getElementById('area-peso').style.display = 'none'; }
        else { document.getElementById('btn-cancelar').click(); }
    }
    if(e.key === 'Enter' && document.activeElement.id === 'peso-input') {
        document.getElementById('btn-aplicar-peso').click();
    }
});

// ===== PAINEL CÓDIGO / QTDE (estilo caixa) =====
document.getElementById('qtde-mais')?.addEventListener('click', () => { const c=document.getElementById('campo-qtde'); c.value=(parseInt(c.value)||1)+1; });
document.getElementById('qtde-menos')?.addEventListener('click', () => { const c=document.getElementById('campo-qtde'); c.value=Math.max(1,(parseInt(c.value)||1)-1); });
document.getElementById('campo-codigo')?.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const termo = e.target.value.trim().toLowerCase();
    if (!termo) return;
    const produto = produtos.find(p => String(p.codigo_barras||'').toLowerCase() === termo)
        || produtos.find(p => String(p.codigo).toLowerCase() === termo)
        || produtos.find(p => p.nome.toLowerCase() === termo)
        || produtos.find(p => p.nome.toLowerCase().includes(termo));
    if (!produto) { // código de barras não encontrado: cadastrar na hora
        const codigo=e.target.value.trim(); e.target.value='';
        if (window.HortiGestao) return window.HortiGestao.abrirCadastroRapido(codigo);
        return alert('Produto não encontrado pelo código/nome: ' + codigo);
    }
    adicionarAoCarrinho(Number(produto.id));
    e.target.value = '';
});
document.getElementById('valor-recebido')?.addEventListener('input', atualizarTroco);
const selLargura = document.getElementById('largura-recibo');
if (selLargura) {
    selLargura.value = localStorage.getItem('larguraRecibo') || '80';
    selLargura.addEventListener('change', () => localStorage.setItem('larguraRecibo', selLargura.value));
}

// ===== INICIALIZAR =====
renderProdutos();