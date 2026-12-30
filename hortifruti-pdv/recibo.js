/* Impressão de comprovantes térmicos — HortiFruti PDV
   Papel contínuo: 80 mm ou 58 mm (escolha na tela de vendas); retrato; margens zeradas.
   Altura automática conforme o conteúdo. */
(function () {
  'use strict';
  window.abrirJanelaCupom = function () {
    const janela = window.open('', '_blank', 'width=420,height=700');
    if (!janela) alert('O navegador bloqueou a impressão. Permita pop-ups para este site e tente novamente.');
    return janela;
  };

  window.printarCupom = function (texto, janelaExistente) {
    const janela = janelaExistente && !janelaExistente.closed ? janelaExistente : window.abrirJanelaCupom();
    if (!janela) return false;
    const largura = localStorage.getItem('larguraRecibo') === '58' ? 58 : 80;
    const util = largura - 4;
    const fonte = largura === 58 ? 9 : 12;
    const documento = janela.document;
    documento.open();
    documento.write('<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>Comprovante HortiFruti</title>' +
      '<style>' +
      '@page{size:' + largura + 'mm auto;margin:0}' +
      'html,body{width:' + largura + 'mm;margin:0;padding:0;background:#fff;color:#000}' +
      'body{font-family:Arial,sans-serif}' +
      'pre{box-sizing:border-box;width:' + util + 'mm;margin:0;padding:2mm;border:0;' +
      'font-family:"Courier New",monospace;font-size:' + fonte + 'px;line-height:1.25;' +
      'font-weight:400;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}' +
      '@media screen{body{padding:4mm 1mm}pre{width:' + util + 'mm}}' +
      '</style></head><body><pre></pre></body></html>');
    documento.close();
    documento.querySelector('pre').textContent = String(texto || '').trim();
    janela.focus();
    janela.setTimeout(() => janela.print(), 300);
    return true;
  };
})();