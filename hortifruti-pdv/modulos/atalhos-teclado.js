/* Atalhos de teclado do PDV (PC) + cancelamento com senha do fiscal de caixa */
(function () {
  'use strict';
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return String(h); }
  window.senhaFiscalOK = function () {
    var salva = localStorage.getItem('senhaFiscalHash');
    if (!salva) {
      var nova = prompt('🔐 Primeira vez: crie a senha do fiscal de caixa (só ele cancela item/cupom):');
      if (!nova) return false;
      var conf = prompt('Repita a senha do fiscal:');
      if (nova !== conf) { alert('Senhas não conferem.'); return false; }
      localStorage.setItem('senhaFiscalHash', hash(nova));
      alert('✅ Senha do fiscal criada.');
      return true;
    }
    var dig = prompt('🔐 Senha do fiscal de caixa para cancelar:');
    if (dig === null) return false;
    if (hash(dig) !== salva) { alert('❌ Senha do fiscal incorreta. Cancelamento bloqueado.'); return false; }
    return true;
  };
  // Cancelar item (botão X) exige senha do fiscal
  document.addEventListener('click', function (e) {
    var x = e.target.closest && e.target.closest('.remover-item');
    if (x && !window.senhaFiscalOK()) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  // Cancelar cupom inteiro exige senha do fiscal
  document.addEventListener('DOMContentLoaded', function () {
    var bc = document.getElementById('btn-cancelar');
    if (bc) bc.addEventListener('click', function (e) {
      if (!window.senhaFiscalOK()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  });
  var pagamentos = ['dinheiro', 'alimentacao', 'pix', 'cartao_debito', 'cartao_credito', 'crediario'];
  function focar(id) { var el = document.getElementById(id); if (el) { el.focus(); el.select && el.select(); } }
  document.addEventListener('keydown', function (e) {
    if (e.altKey && /^[1-6]$/.test(e.key)) {
      e.preventDefault();
      var btn = document.querySelector('.btn-pag[data-pag="' + pagamentos[Number(e.key) - 1] + '"]');
      if (btn) btn.click();
      return;
    }
    switch (e.key) {
      case 'F1':
        e.preventDefault();
        alert('⌨️ ATALHOS DO PDV\n\nF1 Ajuda\nF2 Buscar produto\nF3 Código do produto\nF4 CPF do cliente\nF6 Valor recebido\nF8 Cancelar último item (senha fiscal)\nF9 Menu gerencial\nF10 Receber e finalizar\nF12 Cancelar cupom (senha fiscal)\nAlt+1 Dinheiro · Alt+2 Alimentação · Alt+3 PIX\nAlt+4 Débito · Alt+5 Crédito · Alt+6 Crediário');
        break;
      case 'F2': e.preventDefault(); focar('campo-busca'); break;
      case 'F3': e.preventDefault(); focar('campo-codigo'); break;
      case 'F4': e.preventDefault(); focar('cliente-cpf'); break;
      case 'F6': e.preventDefault(); focar('valor-recebido'); break;
      case 'F8': {
        e.preventDefault();
        var itens = document.querySelectorAll('.remover-item');
        if (itens.length) itens[itens.length - 1].click();
        break;
      }
      case 'F10': {
        e.preventDefault();
        var bf = document.getElementById('btn-finalizar');
        if (bf) bf.click();
        break;
      }
      case 'F12': {
        e.preventDefault();
        var bc2 = document.getElementById('btn-cancelar');
        if (bc2) bc2.click();
        break;
      }
    }
  });
})();
