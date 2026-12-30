/* Módulo próprio: IMPRESSORA TÉRMICA (equivalente a uma DLL do PDV)
   Recibo em papel contínuo 80mm ou 58mm via janela de impressão do navegador.
   Expõe window.ModuloImpressora e mantém window.abrirJanelaCupom/printarCupom. */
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

  // ===== Impressora térmica Bluetooth (ESC/POS) =====
  var btCharacteristic = null;
  window.conectarImpressoraBluetooth = async function () {
    if (!navigator.bluetooth) { alert('Este navegador não suporta Bluetooth. Use o Chrome no Android ou a impressão pelo navegador.'); return false; }
    try {
      var device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [0x18F0, 0xFF00, '000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb']
      });
      var server = await device.gatt.connect();
      var services = await server.getPrimaryServices();
      for (var i = 0; i < services.length && !btCharacteristic; i++) {
        var chars = await services[i].getCharacteristics();
        for (var j = 0; j < chars.length; j++) {
          if (chars[j].properties.write || chars[j].properties.writeWithoutResponse) { btCharacteristic = chars[j]; break; }
        }
      }
      if (!btCharacteristic) { alert('Impressora conectada, mas não achei o canal de impressão. Tente a impressão pelo navegador.'); return false; }
      try { localStorage.setItem('impressoraBluetooth', device.name || 'Impressora térmica'); } catch (e) {}
      alert('🖨️ Impressora Bluetooth conectada: ' + (device.name || 'térmica'));
      return true;
    } catch (e) {
      if (e && e.name !== 'NotFoundError') alert('Não consegui conectar na impressora Bluetooth. Confira se ela está ligada e pareada.');
      return false;
    }
  };
  window.imprimirBluetooth = async function (texto) {
    if (!btCharacteristic) { var ok = await window.conectarImpressoraBluetooth(); if (!ok) return false; }
    try {
      var limpo = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      var bytes = new TextEncoder().encode('\x1B@' + limpo.trim() + '\n\n\n\x1DV\x00');
      for (var i = 0; i < bytes.length; i += 180) {
        var chunk = bytes.slice(i, i + 180);
        if (btCharacteristic.properties.writeWithoutResponse) await btCharacteristic.writeValueWithoutResponse(chunk);
        else await btCharacteristic.writeValue(chunk);
      }
      return true;
    } catch (e) {
      btCharacteristic = null;
      alert('A impressora Bluetooth desconectou. Toque em conectar e tente de novo.');
      return false;
    }
  };
  window.testarImpressora = async function () {
    var texto = 'HORTIFRUTI - TESTE DE IMPRESSORA\n--------------------------------\nImpressora termica funcionando!\n' +
      new Date().toLocaleString('pt-BR') + '\nAV Solucoes Digitais\n';
    if (btCharacteristic || localStorage.getItem('impressoraBluetooth')) {
      if (await window.imprimirBluetooth(texto)) return;
    }
    window.printarCupom(texto);
  };
  // Se houver impressora Bluetooth conectada, o cupom da venda vai direto pra ela.
  var printarOriginal = window.printarCupom;
  window.printarCupom = function (texto, janelaExistente) {
    if (btCharacteristic) {
      window.imprimirBluetooth(texto).then(function (ok) { if (!ok) printarOriginal(texto, janelaExistente); });
      return true;
    }
    return printarOriginal(texto, janelaExistente);
  };

window.ModuloImpressora={abrirJanelaCupom:window.abrirJanelaCupom,printarCupom:window.printarCupom,conectarBluetooth:window.conectarImpressoraBluetooth,testar:window.testarImpressora};
})();