/* Módulo próprio: CUPOM NO WHATSAPP DO CLIENTE (a "impressora" é o WhatsApp)
   - Durante a venda: botão envia o link do cupom ao vivo (recibo-cliente.html?t=...)
     para o WhatsApp do cliente, que acompanha item a item em tempo real.
   - Ao finalizar: modal com o cupom formatado e botão que abre wa.me do cliente
     com a mensagem pronta (itens, quantidades, preços, total, troco, data e link).
   IMPORTANTE: sem a WhatsApp Business API oficial não existe envio 100% automático
   e silencioso; o botão abre a conversa pronta e o caixa toca em enviar.
   Nenhuma mensagem é enviada por este código sozinho. */
(function () {
  'use strict';
  var AREA_CLIENTE = 'https://av-solucoes-digitais.vercel.app/hortifruti-cliente.html';
  var NOTA_API = 'Envio automático sem tocar na tela exige a WhatsApp Business API oficial. Sem ela, o botão abre a conversa do cliente com o cupom pronto: é só tocar em enviar.';
  var ultimaVenda = null, ultimaUrlRecibo = '';

  function el(id) { return document.getElementById(id); }
  function moeda(v) { return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ','); }
  function normalizarTelefone(t) {
    var d = String(t || '').replace(/\D/g, '');
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return (d.length >= 12 && d.length <= 13) ? d : '';
  }
  function pagamentoNome(f) {
    return ({ dinheiro: 'Dinheiro', alimentacao: 'Alimentação', pix: 'PIX', cartao_debito: 'Cartão de débito', cartao_credito: 'Cartão de crédito', crediario: 'Crediário' })[f] || String(f || '').toUpperCase();
  }
  function linhasItens(itens) {
    return (itens || []).map(function (i) {
      var qtd = Number(i.quantidade) || 0, preco = Number(i.preco) || 0;
      var desc = Number(i.descontoValor != null ? i.descontoValor : i.desconto) || 0;
      var qtdTxt = (i.unidade === 'kg' ? qtd.toFixed(3).replace('.', ',') : String(qtd).replace('.', ','));
      return '• ' + (i.emoji ? i.emoji + ' ' : '') + i.nome + '\n   ' + qtdTxt + ' ' + (i.unidade || 'un') + ' x ' + moeda(preco) +
        (desc > 0 ? '  (desconto -' + moeda(desc) + ')' : '') + ' = *' + moeda(preco * qtd - desc) + '*';
    }).join('\n');
  }
  function montarMensagemCupom(venda, urlRecibo) {
    var data = venda && venda.data ? new Date(venda.data) : new Date();
    var txt = '🧾 *Cupom da sua compra — Hortifruti*\n' +
      data.toLocaleString('pt-BR') + (venda && venda.numero ? ' · Venda nº ' + venda.numero : '') + '\n' +
      '————————————\n' + linhasItens(venda && venda.itens) + '\n————————————\n';
    if (Number(venda && venda.desconto) > 0) txt += 'Subtotal: ' + moeda(venda.subtotal) + '\nDesconto: -' + moeda(venda.desconto) + '\n';
    txt += '*TOTAL: ' + moeda(venda && venda.total) + '*\n';
    if (venda && venda.formaPagamento) txt += 'Pagamento: ' + pagamentoNome(venda.formaPagamento) + '\n';
    if (Number(venda && venda.recebido) > 0) txt += 'Recebido: ' + moeda(venda.recebido) + '\nTroco: ' + moeda(Math.max(0, Number(venda.recebido) - Number(venda.total || 0))) + '\n';
    txt += '\n📱 Acompanhe sua compra e seu histórico: ' + (urlRecibo || AREA_CLIENTE) + '\nObrigado! Volte sempre! 🥦';
    return txt;
  }
  function linkWhatsApp(telefone, mensagem) {
    var tel = normalizarTelefone(telefone);
    return tel ? 'https://wa.me/' + tel + '?text=' + encodeURIComponent(mensagem) : '';
  }

  // ===== Modal pós-venda =====
  function garantirModal() {
    if (el('modal-cupom-whatsapp')) return;
    var m = document.createElement('div');
    m.id = 'modal-cupom-whatsapp';
    m.style.cssText = 'display:none;position:fixed;inset:0;background:#0009;z-index:10020;align-items:center;justify-content:center;padding:14px';
    m.innerHTML =
      '<div style="background:#fff;border-radius:14px;padding:18px;max-width:430px;width:100%;max-height:92vh;overflow:auto;box-sizing:border-box">' +
      '<h3 style="margin:0 0 6px;color:#256029">💬 Cupom no WhatsApp do cliente</h3>' +
      '<p style="margin:0 0 10px;font-size:.88rem;color:#445">A “impressora” desta venda é o WhatsApp do cliente. Confira o número e toque no botão verde: a conversa abre com o cupom pronto.</p>' +
      '<label style="display:block;font-size:.85rem;font-weight:600;margin-bottom:4px">WhatsApp do cliente (com DDD)</label>' +
      '<input id="cupom-wa-telefone" inputmode="tel" placeholder="Ex.: 11 99999-9999" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd8c7;border-radius:8px;font-size:1rem">' +
      '<pre id="cupom-wa-preview" style="white-space:pre-wrap;word-break:break-word;background:#f1f8e9;border:1px solid #c8e6c9;border-radius:8px;padding:10px;font-size:.82rem;max-height:240px;overflow:auto"></pre>' +
      '<button type="button" id="cupom-baixar-imagem" style="display:block;width:100%;text-align:center;background:#6a1b9a;color:#fff;font-weight:700;font-size:1.05rem;padding:14px;border-radius:10px;border:0;margin-bottom:8px">🖼️ Baixar imagem do cupom (Mecolour/FlashToy)</button>' +
      '<button type="button" id="cupom-imprimir-termica" style="display:block;width:100%;text-align:center;background:#1a237e;color:#fff;font-weight:700;font-size:1.05rem;padding:14px;border-radius:10px;border:0;margin-bottom:8px">🖨️ Imprimir na térmica agora</button>' +
      '<a id="cupom-wa-enviar" href="#" target="_blank" rel="noopener" style="display:block;text-align:center;background:#25d366;color:#fff;font-weight:700;font-size:1.05rem;padding:14px;border-radius:10px;text-decoration:none">💬 Enviar cupom no WhatsApp</a>' +
      '<p id="cupom-wa-aviso" style="font-size:.8rem;color:#b3261e;min-height:1em"></p>' +
      '<p style="font-size:.78rem;color:#667">' + NOTA_API + '</p>' +
      '<button type="button" id="cupom-wa-fechar" class="btn-acao btn-secundario" style="width:100%">Fechar (não enviar agora)</button>' +
      '</div>';
    document.body.appendChild(m);
    el('cupom-wa-fechar').addEventListener('click', function () { m.style.display = 'none'; });
    el('cupom-baixar-imagem').addEventListener('click', function () {
      var venda = ultimaVenda || {};
      var data = venda.data ? new Date(venda.data) : new Date();
      var linhas = ['HORTIFRUTI', data.toLocaleString('pt-BR') + (venda.numero ? '  Venda ' + venda.numero : ''), '------------------------------'];
      (venda.itens || []).forEach(function (i) {
        var q = Number(i.quantidade) || 0, pr = Number(i.preco) || 0;
        var desc = Number(i.descontoValor != null ? i.descontoValor : i.desconto) || 0;
        linhas.push(String(i.nome || '').toUpperCase().slice(0, 30));
        linhas.push('  ' + String(q).replace('.', ',') + ' ' + (i.unidade || 'un') + ' x ' + moeda(pr) + ' = ' + moeda(pr * q - desc));
      });
      linhas.push('------------------------------');
      if (Number(venda.desconto) > 0) linhas.push('Desconto: -' + moeda(venda.desconto));
      linhas.push('TOTAL: ' + moeda(venda.total));
      if (venda.formaPagamento) linhas.push('Pagamento: ' + pagamentoNome(venda.formaPagamento));
      if (Number(venda.recebido) > 0) linhas.push('Recebido: ' + moeda(venda.recebido) + '  Troco: ' + moeda(Math.max(0, Number(venda.recebido) - Number(venda.total || 0))));
      linhas.push('', 'Cadastre esta compra no seu CPF:', 'aponte a camera para o QR Code');
      function desenhar(qrImg) {
        var c = document.createElement('canvas');
        c.width = 384; c.height = linhas.length * 24 + (qrImg ? 250 : 60);
        var x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.fillStyle = '#000'; x.font = 'bold 19px monospace';
        linhas.forEach(function (l, i) { x.fillText(l, 8, 30 + i * 24); });
        if (qrImg) x.drawImage(qrImg, 72, linhas.length * 24 + 16, 240, 240);
        x.font = 'bold 17px monospace';
        x.fillText('Obrigado! Volte sempre!', 8, c.height - 12);
        var a = document.createElement('a');
        a.download = 'cupom-hortifruti.png';
        a.href = c.toDataURL('image/png');
        a.click();
      }
      var linkCadastro = ultimaUrlRecibo || AREA_CLIENTE;
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { desenhar(img); };
      img.onerror = function () { desenhar(null); };
      img.src = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(linkCadastro);
    });
    el('cupom-imprimir-termica').addEventListener('click', function () {
      var texto = montarMensagemCupom(ultimaVenda, ultimaUrlRecibo).replace(/\*/g, '');
      if (window.printarCupom) window.printarCupom(texto);
      else alert('Módulo de impressão não carregou. Atualize a página.');
    });
    el('cupom-wa-telefone').addEventListener('input', atualizarLinkModal);
    el('cupom-wa-enviar').addEventListener('click', function (ev) {
      if (!atualizarLinkModal()) { ev.preventDefault(); el('cupom-wa-telefone').focus(); }
    });
  }
  function atualizarLinkModal() {
    var tel = el('cupom-wa-telefone') ? el('cupom-wa-telefone').value : '';
    var link = linkWhatsApp(tel, montarMensagemCupom(ultimaVenda, ultimaUrlRecibo));
    var a = el('cupom-wa-enviar');
    if (a) a.href = link || '#';
    if (el('cupom-wa-aviso')) el('cupom-wa-aviso').textContent = link ? '' : 'Informe um WhatsApp válido com DDD para liberar o envio.';
    return !!link;
  }
  window.mostrarCupomWhatsApp = function (venda, urlRecibo) {
    ultimaVenda = venda || null;
    ultimaUrlRecibo = urlRecibo || '';
    garantirModal();
    var tel = (venda && venda.cliente && venda.cliente.telefone) || '';
    el('cupom-wa-telefone').value = tel;
    el('cupom-wa-preview').textContent = montarMensagemCupom(ultimaVenda, ultimaUrlRecibo);
    atualizarLinkModal();
    el('modal-cupom-whatsapp').style.display = 'flex';
    if (!normalizarTelefone(tel)) setTimeout(function () { el('cupom-wa-telefone').focus(); }, 60);
  };

  // ===== Destino do cupom (WhatsApp / impressora / ambos) =====
  window.destinoCupomPDV = function () {
    var s = el('destino-cupom');
    return s ? s.value : 'whatsapp';
  };

  // ===== Cupom ao vivo durante a venda =====
  function enviarAoVivo() {
    var tel = el('cliente-telefone') ? el('cliente-telefone').value : '';
    if (!normalizarTelefone(tel)) {
      alert('Informe o WhatsApp do cliente (com DDD) no campo Telefone para enviar o cupom ao vivo.');
      if (el('cliente-telefone')) el('cliente-telefone').focus();
      return;
    }
    var url = (window.obterUrlReciboAoVivo && window.obterUrlReciboAoVivo()) || '';
    var itens = (window.obterCarrinhoPDV && window.obterCarrinhoPDV()) || [];
    var resumo = (window.resumoCarrinhoPDV && window.resumoCarrinhoPDV()) || null;
    var nome = el('cliente-nome') && el('cliente-nome').value.trim();
    var msg = '🧾 *Sua compra no Hortifruti — cupom ao vivo*' + (nome ? '\nOlá, ' + nome + '!' : '') +
      '\nAcompanhe item a item, em tempo real, enquanto passa no caixa:\n' + (url || AREA_CLIENTE);
    if (itens.length && resumo) {
      msg += '\n\nAté agora:\n' + linhasItens(itens.map(function (i, idx) {
        return { emoji: i.emoji, nome: i.nome, quantidade: i.quantidade, unidade: i.unidade, preco: i.preco, desconto: (resumo.descontosPorItem || [])[idx] || 0 };
      })) + '\n*Total parcial: ' + moeda(resumo.total) + '*';
    }
    if (!url) msg += '\n\n(Para o link ao vivo desta compra, o caixa informa seu CPF e cadastra/seleciona você antes de passar os itens.)';
    window.open(linkWhatsApp(tel, msg), '_blank', 'noopener');
  }

  document.addEventListener('DOMContentLoaded', function () {
    var s = el('destino-cupom');
    if (s) {
      var salvo = null;
      try { salvo = localStorage.getItem('destinoCupom'); } catch (e) {}
      if (salvo) s.value = salvo;
      s.addEventListener('change', function () { try { localStorage.setItem('destinoCupom', s.value); } catch (e) {} });
    }
    var b = el('btn-cupom-whatsapp-ao-vivo');
    if (b) b.addEventListener('click', enviarAoVivo);
  });

  window.CupomWhatsApp = { montarMensagemCupom: montarMensagemCupom, linkWhatsApp: linkWhatsApp, normalizarTelefone: normalizarTelefone, notaApi: NOTA_API };
})();
