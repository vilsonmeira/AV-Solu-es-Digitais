/* Contador de visitas AV Soluções Digitais — agregado e sem identificar pessoas.
   Registra apenas página, origem (ex.: Facebook) e tipo de aparelho. Sem IP, sem nome. */
(function () {
  try {
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;
    var pagina = location.pathname;
    if (pagina === '/escala/index.html') pagina = '/escala/';
    if (pagina === '/contabilidade/index.html') pagina = '/contabilidade/';
    if (pagina === '/farol/index.html') pagina = '/farol/';
    var permitidas = ['/', '/index.html', '/projetos.html', '/sync-ford.html', '/btc.html', '/congregacao.html', '/escala/', '/contabilidade/', '/farol/'];
    if (permitidas.indexOf(pagina) < 0) return;
    // Evita contar recarregamentos repetidos na mesma aba em poucos minutos
    var chave = 'av-visita:' + pagina;
    var ultima = Number(sessionStorage.getItem(chave) || 0);
    if (Date.now() - ultima < 5 * 60 * 1000) return;
    sessionStorage.setItem(chave, String(Date.now()));

    var utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
    var ref = (document.referrer || '').toLowerCase();
    var origem = 'direto';
    if (/facebook|fb\.|fbclid/.test(utm + ' ' + ref + ' ' + location.search.toLowerCase())) origem = 'facebook';
    else if (/instagram/.test(utm + ' ' + ref)) origem = 'instagram';
    else if (/whatsapp|wa\.me/.test(utm + ' ' + ref)) origem = 'whatsapp';
    else if (/google/.test(utm + ' ' + ref)) origem = 'google';
    else if (ref && ref.indexOf(location.hostname) < 0) origem = 'outro';
    else if (utm) origem = 'outro';

    var ua = navigator.userAgent || '';
    var aparelho = /ipad|tablet/i.test(ua) ? 'tablet'
      : (/mobi|android|iphone/i.test(ua) || Math.min(screen.width, screen.height) < 768 ? 'celular' : 'computador');

    fetch('https://zeejleodbzmtvtowwhaq.supabase.co/rest/v1/rpc/visitas_registrar', {
      method: 'POST',
      headers: {
        'apikey': 'sb_publishable_vMyY7rBOPp2blqEnrkRZJQ_NDuQ1btd',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ p_pagina: pagina, p_origem: origem, p_aparelho: aparelho }),
      keepalive: true
    }).catch(function () {});
  } catch (e) { /* contador nunca pode quebrar a página */ }
})();
