/* Módulo próprio: IMPRESSORA TÉRMICA (equivalente a uma DLL do PDV)
   Recibo em papel contínuo 80mm ou 58mm via janela de impressão do navegador.
   Expõe window.ModuloImpressora e mantém window.abrirJanelaCupom/printarCupom. */
/* Impressão de comprovantes térmicos — HortiFruti PDV
   Papel contínuo: 80 mm ou 58 mm (escolha na tela de vendas); retrato; margens zeradas.
   Altura automática conforme o conteúdo. */
(function () {
  'use strict';
  window.abrirJanelaCupom = function () { return null; };

  window.printarCupom = function (texto, janelaExistente) {
    const largura = localStorage.getItem('larguraRecibo') === '58' ? 58 : 80;
    const util = largura - 4;
    const fonte = largura === 58 ? 9 : 12;
    // Imprime por iframe escondido na própria página (sem janela em branco no celular)
    let frame = document.getElementById('frame-impressao-cupom');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'frame-impressao-cupom';
      frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      document.body.appendChild(frame);
    }
    const documento = frame.contentWindow.document;
    documento.open();
    documento.write('<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8">' +
      '<title>Comprovante HortiFruti</title><style>' +
      '@page{size:' + largura + 'mm auto;margin:0}' +
      'html,body{width:' + largura + 'mm;margin:0;padding:0;background:#fff;color:#000}' +
      'pre{box-sizing:border-box;width:' + util + 'mm;margin:0;padding:2mm;' +
      'font-family:"Courier New",monospace;font-size:' + fonte + 'px;line-height:1.25;' +
      'white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body><pre></pre></body></html>');
    documento.close();
    documento.querySelector('pre').textContent = String(texto || '').trim();
    setTimeout(function () { frame.contentWindow.focus(); frame.contentWindow.print(); }, 250);
    return true;
  };

  // ===== Impressora térmica Bluetooth (ESC/POS) =====
  var btCharacteristic = null; var btTodas = [];
  window.conectarImpressoraBluetooth = async function () {
    if (!navigator.bluetooth) { alert('Este navegador não suporta Bluetooth. Use o Chrome no Android ou a impressão pelo navegador.'); return false; }
    try {
      var device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [0x18F0, 0xFF00, 0xFFE0, 0xFFF0, 0xAE30, '000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2']
      });
      var server = await device.gatt.connect();
      var services = await server.getPrimaryServices();
      for (var i = 0; i < services.length && !btCharacteristic; i++) {
        var chars = await services[i].getCharacteristics();
        for (var j = 0; j < chars.length; j++) {
          if (chars[j].properties.write || chars[j].properties.writeWithoutResponse) {
            btTodas.push(chars[j]);
            if (!btCharacteristic) btCharacteristic = chars[j];
          }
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
      var alvos = btTodas.length ? btTodas : [btCharacteristic];
      for (var a = 0; a < alvos.length; a++) {
        try {
          for (var i = 0; i < bytes.length; i += 100) {
            var chunk = bytes.slice(i, i + 100);
            if (alvos[a].properties.writeWithoutResponse) await alvos[a].writeValueWithoutResponse(chunk);
            else await alvos[a].writeValue(chunk);
            await new Promise(function (r) { setTimeout(r, 30); });
          }
        } catch (e2) {}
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