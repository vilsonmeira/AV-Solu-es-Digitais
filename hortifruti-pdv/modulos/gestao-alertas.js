/* Módulo próprio: ALERTAS E GESTÃO (auditoria 19/12/2026)
   - Botão piscando nos produtos SEM PREÇO, com atualização rápida (gerente).
   - Código de barras: leitor pela câmera (quando o aparelho suporta),
     busca pelo campo Código e CADASTRO NA HORA se não encontrar.
   - Alertas de estoque baixo/zerado e validade, custo e margem,
     painel gerencial e exportação da lista de reposição/preços (CSV). */
(function () {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = n => 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',');
  const lista = () => (typeof produtos !== 'undefined' && Array.isArray(produtos)) ? produtos : [];
  const ehGerente = () => window.pdvAuth?.papel === 'gerente';
  const sb = () => window.pdvAuth?.supabase;

  function estilo() {
    if (document.getElementById('gestao-alertas-style')) return;
    const s = document.createElement('style');
    s.id = 'gestao-alertas-style';
    s.textContent = `
      @keyframes horti-pisca{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.97)}}
      .btn-sem-preco{background:#c62828;color:#fff;border:0;border-radius:8px;padding:9px 10px;
        font-weight:800;cursor:pointer;animation:horti-pisca 1s infinite;width:100%;font-size:.85rem}
      .selo-alerta{display:inline-block;border-radius:20px;padding:2px 8px;font-size:.68rem;font-weight:800;margin-top:4px}
      .selo-estoque{background:#fff3e0;color:#b26a00}.selo-validade{background:#ffebee;color:#b3261e}
      .selo-ok{background:#e8f5e9;color:#256029}
      #horti-alertas{background:#fff8e1;border:2px solid #f9a825;border-radius:12px;padding:12px 14px;margin:0 0 14px}
      #horti-alertas[hidden]{display:none}
      #horti-alertas h3{margin:0 0 8px;color:#6c5722;font-size:1rem}
      .horti-alertas-botoes{display:flex;gap:8px;flex-wrap:wrap}
      .horti-alertas-botoes button{border:0;border-radius:9px;padding:11px 14px;font-weight:800;cursor:pointer;background:#2e7d32;color:#fff}
      .horti-alertas-botoes button.piscando{background:#c62828;animation:horti-pisca 1s infinite}
      .horti-alertas-botoes button.sec{background:#e8f5e9;color:#205c28}
      .horti-modal{position:fixed;inset:0;background:#000a;z-index:10020;display:flex;align-items:center;justify-content:center;padding:14px}
      .horti-modal[hidden]{display:none}
      .horti-caixa{background:#fff;border-radius:14px;padding:20px;max-width:560px;width:100%;max-height:92vh;overflow:auto}
      .horti-caixa h3{margin:0 0 6px;color:#205c28}
      .horti-caixa label{display:block;font-weight:700;margin:12px 0 5px;font-size:.9rem}
      .horti-caixa input,.horti-caixa select{width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd8cc;border-radius:8px;font-size:16px}
      .horti-grade{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
      @media(max-width:520px){.horti-grade{grid-template-columns:1fr}}
      .horti-acoes{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
      .horti-acoes button{flex:1;border:0;border-radius:9px;padding:14px;font-weight:800;cursor:pointer;background:#2e7d32;color:#fff;font-size:1rem}
      .horti-acoes button.sec{background:#e8f5e9;color:#205c28}
      .horti-linha{display:grid;grid-template-columns:1fr 110px 110px auto;gap:8px;align-items:center;padding:9px 0;border-top:1px solid #eee}
      .horti-linha input{padding:10px;border:1px solid #cbd8cc;border-radius:8px;width:100%;box-sizing:border-box}
      .horti-linha button{border:0;border-radius:8px;padding:11px 12px;background:#2e7d32;color:#fff;font-weight:800;cursor:pointer}
      @media(max-width:520px){.horti-linha{grid-template-columns:1fr 90px}.horti-linha button{grid-column:1/-1}}
      .horti-margem{font-size:.78rem;color:#607060}
      #horti-painel{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 14px}
      #horti-painel .card{background:#fff;border:1px solid #e1e9df;border-radius:12px;padding:14px}
      #horti-painel .card small{color:#657566;font-weight:700}
      #horti-painel .card strong{display:block;font-size:1.5rem;color:#205c28;margin-top:5px}
      #horti-painel .card.alerta strong{color:#c62828}`;
    document.head.appendChild(s);
  }

  function contagens() {
    const ps = lista();
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const em7 = new Date(hoje); em7.setDate(em7.getDate() + 7);
    const val = p => p.validade ? new Date(p.validade + 'T12:00:00') : null;
    return {
      semPreco: ps.filter(p => !(Number(p.preco) > 0)),
      negativos: ps.filter(p => Number(p.estoque || 0) < 0),
      semEstoque: ps.filter(p => Number(p.estoque || 0) === 0),
      baixo: ps.filter(p => Number(p.estoque || 0) > 0 && Number(p.estoque) <= Number(p.minimo || 0)),
      vencidos: ps.filter(p => val(p) && val(p) < hoje),
      validade7: ps.filter(p => val(p) && val(p) >= hoje && val(p) <= em7),
    };
  }

  function margemTexto(preco, custo) {
    preco = Number(preco) || 0; custo = Number(custo) || 0;
    if (!preco || !custo) return '';
    const margem = (preco - custo) / preco * 100;
    const markup = (preco / custo - 1) * 100;
    return 'custo ' + brl(custo) + ' · margem ' + margem.toFixed(1).replace('.', ',') +
      '% · markup ' + markup.toFixed(1).replace('.', ',') + '%';
  }

  function modal(id, titulo, corpo) {
    fecharModal(id);
    const m = document.createElement('div');
    m.className = 'horti-modal'; m.id = id;
    m.innerHTML = '<div class="horti-caixa" role="dialog" aria-label="' + esc(titulo) + '">' +
      '<h3>' + esc(titulo) + '</h3>' + corpo + '</div>';
    m.addEventListener('click', e => { if (e.target === m) fecharModal(id); });
    document.body.appendChild(m);
    return m;
  }
  function fecharModal(id) { document.getElementById(id)?.remove(); }

  // ===== Atualização rápida de preço (botão piscando) =====
  function abrirSemPreco() {
    const { semPreco } = contagens();
    const corpo = semPreco.length
      ? '<p>' + semPreco.length + ' produto(s) sem preço. Digite o preço (e o custo, se souber) e toque em Salvar.' +
        (ehGerente() ? '' : '<br><strong>Somente o gerente pode salvar preço.</strong>') + '</p>' +
        semPreco.map(p =>
          '<div class="horti-linha" data-id="' + Number(p.id) + '">' +
          '<div><strong>' + esc(p.emoji || '🥬') + ' ' + esc(p.nome) + '</strong>' +
          '<div class="horti-margem">' + esc(p.categoria) + ' · /' + esc(p.unidade) +
          ' · estoque ' + esc(p.estoque ?? 0) + '</div></div>' +
          '<input type="number" class="hp-preco" min="0.01" step="0.01" placeholder="Preço R$" inputmode="decimal">' +
          '<input type="number" class="hp-custo" min="0" step="0.01" placeholder="Custo R$" inputmode="decimal" value="' +
            (Number(p.custo) > 0 ? Number(p.custo).toFixed(2) : '') + '">' +
          '<button type="button" class="hp-salvar">Salvar</button></div>').join('') +
        '<div class="horti-acoes"><button type="button" class="sec" id="hp-fechar">Fechar</button></div>'
      : '<p>🎉 Nenhum produto sem preço.</p><div class="horti-acoes">' +
        '<button type="button" class="sec" id="hp-fechar">Fechar</button></div>';
    const m = modal('horti-modal-preco', '⚠️ Produtos sem preço', corpo);
    m.querySelector('#hp-fechar').addEventListener('click', () => fecharModal('horti-modal-preco'));
    m.querySelectorAll('.hp-salvar').forEach(btn => btn.addEventListener('click', async () => {
      const linha = btn.closest('.horti-linha');
      const id = Number(linha.dataset.id);
      const preco = parseFloat(linha.querySelector('.hp-preco').value);
      const custo = parseFloat(linha.querySelector('.hp-custo').value);
      if (!(preco > 0)) return alert('Digite um preço maior que zero.');
      if (!sb()) return alert('Entre no sistema para salvar o preço na nuvem.');
      btn.disabled = true; btn.textContent = 'Salvando…';
      const { data, error } = await sb().rpc('hortifruti_update_product_price', {
        p_product_id: id, p_preco: preco, p_custo: Number.isFinite(custo) ? custo : null,
      });
      if (error) { btn.disabled = false; btn.textContent = 'Salvar'; return alert(error.message); }
      const p = lista().find(x => Number(x.id) === id);
      if (p && data) { p.preco = Number(data.preco); p.custo = Number(data.custo || 0); }
      if (typeof salvarDados === 'function') salvarDados('produtos', produtos);
      if (typeof renderProdutos === 'function') renderProdutos();
      linha.remove(); atualizarBanner();
      if (!m.querySelector('.horti-linha')) fecharModal('horti-modal-preco');
    }));
    m.querySelector('.hp-preco')?.focus();
  }

  // ===== Cadastro imediato pelo código de barras =====
  function abrirCadastroRapido(codigo) {
    const corpo =
      '<p>Código <strong>' + esc(codigo) + '</strong> não encontrado. Cadastre agora e ele já entra na venda.</p>' +
      '<label>Nome do produto<input id="hr-nome" maxlength="100" placeholder="Ex.: Leite integral 1L"></label>' +
      '<div class="horti-grade">' +
      '<label>Preço de venda (R$)<input id="hr-preco" type="number" min="0.01" step="0.01" inputmode="decimal"></label>' +
      '<label>Custo (R$, opcional)<input id="hr-custo" type="number" min="0" step="0.01" inputmode="decimal"></label>' +
      '<label>Unidade<select id="hr-unidade"><option value="un">unidade</option><option value="kg">kg</option></select></label>' +
      '<label>Categoria<select id="hr-categoria"><option value="outros">Outros</option><option value="frutas">Frutas</option>' +
      '<option value="legumes">Legumes</option><option value="verduras">Verduras</option><option value="temperos">Temperos</option>' +
      '<option value="bebidas">Bebidas</option></select></label>' +
      '<label>Estoque que entrou<input id="hr-estoque" type="number" min="0" step="0.001" value="1"></label>' +
      '<label>Estoque mínimo<input id="hr-minimo" type="number" min="0" step="0.001" value="1"></label>' +
      '<label>Validade (opcional)<input id="hr-validade" type="date"></label></div>' +
      '<p class="horti-margem" id="hr-margem"></p>' +
      '<div class="horti-acoes"><button type="button" class="sec" id="hr-cancelar">Cancelar</button>' +
      '<button type="button" id="hr-salvar">Cadastrar e adicionar à venda</button></div>';
    const m = modal('horti-modal-cadastro', '📷 Cadastrar produto pelo código', corpo);
    const $ = id => m.querySelector('#' + id);
    const mostrarMargem = () => { $('hr-margem').textContent = margemTexto($('hr-preco').value, $('hr-custo').value); };
    $('hr-preco').addEventListener('input', mostrarMargem);
    $('hr-custo').addEventListener('input', mostrarMargem);
    $('hr-cancelar').addEventListener('click', () => fecharModal('horti-modal-cadastro'));
    $('hr-salvar').addEventListener('click', async () => {
      const nome = $('hr-nome').value.trim();
      const preco = parseFloat($('hr-preco').value);
      if (nome.length < 2) return alert('Informe o nome do produto.');
      if (!(preco > 0)) return alert('Informe um preço maior que zero.');
      if (!sb()) return alert('Entre no sistema para cadastrar na nuvem.');
      const btn = $('hr-salvar'); btn.disabled = true; btn.textContent = 'Cadastrando…';
      const { data, error } = await sb().rpc('hortifruti_quick_register_product', {
        p_codigo_barras: codigo, p_nome: nome, p_preco: preco,
        p_unidade: $('hr-unidade').value, p_categoria: $('hr-categoria').value,
        p_estoque: parseFloat($('hr-estoque').value) || 0,
        p_minimo: parseFloat($('hr-minimo').value) || 0,
        p_custo: parseFloat($('hr-custo').value) || 0,
        p_validade: $('hr-validade').value || null,
      });
      if (error) { btn.disabled = false; btn.textContent = 'Cadastrar e adicionar à venda'; return alert(error.message); }
      const novo = data.product;
      const convertido = { ...novo, id: Number(novo.id), preco: Number(novo.preco),
        custo: Number(novo.custo || 0), estoque: Number(novo.estoque), minimo: Number(novo.minimo) };
      const existente = lista().findIndex(p => Number(p.id) === convertido.id);
      if (existente >= 0) produtos[existente] = { ...produtos[existente], ...convertido };
      else produtos.push(convertido);
      if (typeof salvarDados === 'function') salvarDados('produtos', produtos);
      if (typeof renderProdutos === 'function') renderProdutos();
      fecharModal('horti-modal-cadastro');
      atualizarBanner();
      if (typeof adicionarAoCarrinho === 'function') adicionarAoCarrinho(convertido.id);
    });
    $('hr-nome').focus();
  }

  function procurarCodigo(codigo) {
    const termo = String(codigo || '').trim();
    if (!termo) return false;
    const p = lista().find(x => String(x.codigo_barras || '') === termo || String(x.codigo || '') === termo);
    if (p) {
      if (!(Number(p.preco) > 0)) { abrirSemPreco(); return true; }
      if (typeof adicionarAoCarrinho === 'function') adicionarAoCarrinho(Number(p.id));
      return true;
    }
    abrirCadastroRapido(termo);
    return true;
  }

  // Leitor de código de barras pela câmera (BarcodeDetector, quando houver).
  async function lerCamera() {
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia)
      return alert('Este aparelho/navegador não lê código de barras pela câmera. ' +
        'Use o leitor USB ou digite o código no campo Código e aperte Enter — se não encontrar, abre o cadastro na hora.');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    } catch (e) { return alert('Não foi possível abrir a câmera: ' + e.message); }
    const m = modal('horti-modal-camera', '📷 Aponte para o código de barras',
      '<video id="hr-video" autoplay playsinline style="width:100%;border-radius:10px"></video>' +
      '<div class="horti-acoes"><button type="button" class="sec" id="hr-cam-fechar">Cancelar</button></div>');
    const video = m.querySelector('#hr-video');
    video.srcObject = stream;
    const parar = () => { stream.getTracks().forEach(t => t.stop()); fecharModal('horti-modal-camera'); };
    m.querySelector('#hr-cam-fechar').addEventListener('click', parar);
    const detector = new window.BarcodeDetector({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'],
    });
    const inicio = Date.now();
    (async function tentar() {
      if (!document.body.contains(video)) return;
      try {
        const codigos = await detector.detect(video);
        if (codigos.length) { const valor = codigos[0].rawValue; parar(); procurarCodigo(valor); return; }
      } catch (e) { /* quadro ainda não pronto */ }
      if (Date.now() - inicio > 60000) { parar(); return alert('Não consegui ler o código. Tente de novo ou digite o código.'); }
      requestAnimationFrame(tentar);
    })();
  }

  // ===== Relatório de estoque negativo para acerto posterior =====
  async function abrirNegativos() {
    let itens = contagens().negativos.map(p => ({
      produto_id:p.id,codigo:p.codigo,codigo_barras:p.codigo_barras,nome:p.nome,
      emoji:p.emoji,unidade:p.unidade,estoque:Number(p.estoque),deficit:Math.abs(Number(p.estoque))
    }));
    if (sb()) {
      const { data, error } = await sb().rpc('hortifruti_negative_stock_report');
      if (!error && Array.isArray(data)) itens = data;
    }
    const corpo = itens.length
      ? '<p><strong>'+itens.length+' produto(s) com estoque negativo.</strong> A venda não foi bloqueada; acerte informando o estoque contado.'+
        (ehGerente()?'':'<br><strong>Somente o gerente pode salvar o acerto.</strong>')+'</p>'+
        itens.map(p => {
          const ult=p.ultima_venda_negativa;
          const ultTxt=ult?'<div class="horti-margem">Última venda negativa: '+esc(new Date(ult.em).toLocaleString('pt-BR'))+
            (ult.responsavel?' · '+esc(ult.responsavel):'')+
            (ult.detalhes?.venda_numero?' · venda nº '+esc(ult.detalhes.venda_numero):'')+'</div>':'';
          return '<div class="horti-linha" data-id="'+Number(p.produto_id)+'">'+
            '<div><strong>'+esc(p.emoji||'🥬')+' '+esc(p.nome)+'</strong>'+
            '<div class="horti-margem" style="color:#b3261e;font-weight:800">Saldo '+esc(p.estoque)+' '+esc(p.unidade)+
            ' · faltam '+esc(p.deficit)+' '+esc(p.unidade)+' para zerar</div>'+ultTxt+'</div>'+
            '<input type="number" class="hn-contado" step="0.001" placeholder="Estoque contado" inputmode="decimal" aria-label="Estoque contado de '+esc(p.nome)+'">'+
            '<input type="text" class="hn-motivo" maxlength="300" placeholder="Motivo (opcional)" aria-label="Motivo do acerto">'+
            '<button type="button" class="hn-acertar">Acertar</button></div>';
        }).join('')+
        '<div class="horti-acoes"><button type="button" class="sec" id="hn-fechar">Fechar</button></div>'
      : '<p>🎉 Nenhum produto com estoque negativo.</p><div class="horti-acoes"><button type="button" class="sec" id="hn-fechar">Fechar</button></div>';
    const m=modal('horti-modal-negativos','⚠️ Estoque negativo — relatório de acerto',corpo);
    m.querySelector('#hn-fechar').addEventListener('click',()=>fecharModal('horti-modal-negativos'));
    m.querySelectorAll('.hn-acertar').forEach(btn=>btn.addEventListener('click',async()=>{
      const linha=btn.closest('.horti-linha');
      const id=Number(linha.dataset.id);
      const contado=parseFloat(linha.querySelector('.hn-contado').value);
      if(!Number.isFinite(contado)) return alert('Informe o estoque contado (pode ser zero ou positivo).');
      if(!sb()) return alert('Entre no sistema para salvar o acerto na nuvem.');
      btn.disabled=true;btn.textContent='Acertando…';
      const {data,error}=await sb().rpc('hortifruti_adjust_stock',{
        p_product_id:id,p_novo_estoque:contado,
        p_motivo:linha.querySelector('.hn-motivo').value.trim()||'Acerto de estoque negativo'
      });
      if(error){btn.disabled=false;btn.textContent='Acertar';return alert(error.message);}
      const p=lista().find(x=>Number(x.id)===id);
      if(p&&data)p.estoque=Number(data.estoque);
      if(typeof salvarDados==='function')salvarDados('produtos',produtos);
      if(typeof renderProdutos==='function')renderProdutos();
      if(contado<0){
        btn.disabled=false;btn.textContent='Acertar';
        alert('Acerto registrado, mas o saldo continua negativo: '+contado+'.');
      }else linha.remove();
      atualizarBanner();
      if(!m.querySelector('.horti-linha'))fecharModal('horti-modal-negativos');
    }));
    m.querySelector('.hn-contado')?.focus();
  }

  // ===== Banner de alertas + painel + exportação =====
  function exportarCSV() {
    const c = contagens();
    const linhas = [['tipo', 'codigo', 'codigo_barras', 'produto', 'preco', 'custo', 'estoque', 'minimo', 'validade']];
    const add = (tipo, ps) => ps.forEach(p => linhas.push([tipo, p.codigo || '', p.codigo_barras || '',
      p.nome, Number(p.preco || 0).toFixed(2), Number(p.custo || 0).toFixed(2),
      p.estoque ?? 0, p.minimo ?? 0, p.validade || '']));
    add('sem_preco', c.semPreco); add('estoque_negativo', c.negativos); add('sem_estoque', c.semEstoque);
    add('estoque_baixo', c.baixo); add('vencido', c.vencidos); add('validade_7d', c.validade7);
    const csv = linhas.map(l => l.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'hortifruti-alertas-reposicao.csv'; a.click();
    URL.revokeObjectURL(a.href);
  }

  async function painel() {
    const alvo = document.getElementById('horti-painel');
    if (!alvo || !sb()) return;
    const { data, error } = await sb().rpc('hortifruti_manager_dashboard');
    if (error || !data) return;
    const card = (rotulo, valor, alerta) =>
      '<div class="card' + (alerta ? ' alerta' : '') + '"><small>' + esc(rotulo) +
      '</small><strong>' + esc(valor) + '</strong></div>';
    alvo.innerHTML =
      card('VENDAS HOJE', brl(data.vendas_hoje)) +
      card('VENDAS NO MÊS', brl(data.vendas_mes)) +
      card('PRODUTOS', data.produtos) +
      card('SEM PREÇO', data.sem_preco, data.sem_preco > 0) +
      card('ESTOQUE NEGATIVO', data.estoque_negativo ?? contagens().negativos.length, (data.estoque_negativo ?? contagens().negativos.length) > 0) +
      card('SEM ESTOQUE', data.sem_estoque, data.sem_estoque > 0) +
      card('ESTOQUE BAIXO', data.estoque_baixo, data.estoque_baixo > 0) +
      card('VALIDADE ≤ 7 DIAS', data.validade_7d, data.validade_7d > 0) +
      card('VENCIDOS', data.vencidos, data.vencidos > 0) +
      ((data.top_produtos || []).length
        ? '<div class="card"><small>MAIS VENDIDOS</small>' +
          data.top_produtos.map(t => '<div>' + esc(t.nome) + ' — ' + brl(t.valor) + '</div>').join('') + '</div>'
        : '');
  }

  function atualizarBanner() {
    estilo();
    let banner = document.getElementById('horti-alertas');
    const ancora = document.querySelector('.area-produtos') ||
      document.querySelector('.menu-gerencial') || document.querySelector('main');
    if (!ancora) return;
    if (!banner) {
      banner = document.createElement('section');
      banner.id = 'horti-alertas';
      ancora.insertBefore(banner, ancora.firstChild);
      const painelEl = document.createElement('section');
      painelEl.id = 'horti-painel';
      ancora.insertBefore(painelEl, banner.nextSibling);
    }
    const c = contagens();
    const total = c.semPreco.length + c.negativos.length + c.baixo.length + c.vencidos.length + c.validade7.length;
    banner.hidden = !lista().length;
    banner.innerHTML = '<h3>🚨 Alertas da loja</h3><div class="horti-alertas-botoes">' +
      '<button type="button" id="ha-sem-preco" class="' + (c.semPreco.length ? 'piscando' : 'sec') + '">' +
        '⚠️ ' + c.semPreco.length + ' sem preço — atualizar</button>' +
      '<button type="button" id="ha-negativos" class="' + (c.negativos.length ? 'piscando' : 'sec') + '">' +
        '⚠️ ' + c.negativos.length + ' estoque negativo — acertar</button>' +
      '<button type="button" id="ha-camera" class="sec">📷 Ler código de barras</button>' +
      '<button type="button" id="ha-csv" class="sec">⬇️ Lista reposição/preços (CSV)</button></div>' +
      '<p style="margin:9px 0 0;color:#6c5722">' +
      c.negativos.length + ' com estoque negativo · ' + c.semEstoque.length + ' sem estoque · ' + c.baixo.length + ' com estoque baixo · ' +
      c.validade7.length + ' vencendo em até 7 dias · ' + c.vencidos.length + ' vencido(s)' +
      (total ? '' : ' · tudo certo por aqui 🎉') + '</p>';
    banner.querySelector('#ha-sem-preco').addEventListener('click', abrirSemPreco);
    banner.querySelector('#ha-negativos').addEventListener('click', abrirNegativos);
    banner.querySelector('#ha-camera').addEventListener('click', lerCamera);
    banner.querySelector('#ha-csv').addEventListener('click', exportarCSV);
    painel();
  }

  // Na Gestão, os dados vêm da nuvem (antes era só o aparelho, e o PDV
  // sobrescrevia). Produtos/preços/estoque da tela passam a ser os reais.
  async function sincronizarGestao() {
    if (!/gestao\.html$/.test(location.pathname) || !sb()) return;
    const { data, error } = await sb().from('hortifruti_products')
      .select('*').eq('active', true).order('nome');
    if (error || !data?.length) return;
    produtos = data.map(p => ({ id: Number(p.id), codigo: p.codigo, codigo_barras: p.codigo_barras || '',
      nome: p.nome, preco: Number(p.preco), custo: Number(p.custo || 0), validade: p.validade || null,
      unidade: p.unidade, categoria: p.categoria, emoji: p.emoji,
      estoque: Number(p.estoque), minimo: Number(p.minimo) }));
    if (typeof salvarDados === 'function') salvarDados('produtos', produtos);
    ['carregarVG', 'carregarProd', 'carregarEstoque'].forEach(fn => {
      if (typeof window[fn] === 'function') try { window[fn](); } catch (e) {}
    });
    atualizarBanner();
  }

  window.HortiGestao = { atualizarBanner, abrirSemPreco, abrirNegativos, abrirCadastroRapido, procurarCodigo, contagens, sincronizarGestao };
  document.addEventListener('pdv-auth-ready', () => setTimeout(() => { atualizarBanner(); sincronizarGestao(); }, 600));
  document.addEventListener('pdv-demo-ready', () => setTimeout(atualizarBanner, 300));
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => setTimeout(atualizarBanner, 600));
  else setTimeout(atualizarBanner, 600);
})();
