/* Licença comercial do Hortifruti PDV.
   Modelo: teste grátis de 7 dias por aparelho (localStorage) e, depois,
   licença de R$ 5,00 por 30 dias ativada por código recebido no WhatsApp
   após o Pix. O código é validado na nuvem (RPC licenca_ativar, acesso
   anônimo) e só a validade fica guardada neste aparelho.
   O login real do gerente/equipe NÃO passa por esta trava. */
(function (global) {
  'use strict';

  var SUPABASE_URL = 'https://zeejleodbzmtvtowwhaq.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vMyY7rBOPp2blqEnrkRZJQ_NDuQ1btd';
  var APP_ID = 'hortifruti';
  var TRIAL_DIAS = 7;
  var PRECO = 'R$ 5,00';
  var LICENCA_DIAS = 30;
  /* Planos com desconto progressivo (base R$ 5,00 a cada 30 dias). */
  var PLANOS = [
    { dias: 30,  rotulo: '30 dias',             preco: 'R$ 5,00',  desconto: 0,  economia: null },
    { dias: 60,  rotulo: '60 dias',             preco: 'R$ 9,50',  desconto: 5,  economia: 'R$ 0,50' },
    { dias: 120, rotulo: '120 dias',            preco: 'R$ 18,00', desconto: 10, economia: 'R$ 2,00' },
    { dias: 240, rotulo: '240 dias',            preco: 'R$ 34,00', desconto: 15, economia: 'R$ 6,00' },
    { dias: 365, rotulo: '12 meses (365 dias)', preco: 'R$ 48,00', desconto: 20, economia: 'R$ 12,00' }
  ];
  function planoDe(dias) {
    for (var i = 0; i < PLANOS.length; i++) if (PLANOS[i].dias === Number(dias)) return PLANOS[i];
    return PLANOS[0];
  }
  var WHATSAPP_NUMERO = '5511910592208';
  var CHAVE_TRIAL = 'hortifruti_trial_inicio';
  var CHAVE_LICENCA = 'hortifruti_licenca_expira_em';
  var DIA_MS = 24 * 60 * 60 * 1000;

  function ler(chave) {
    try { return global.localStorage ? global.localStorage.getItem(chave) : null; }
    catch (e) { return null; }
  }
  function gravar(chave, valor) {
    try { if (global.localStorage) global.localStorage.setItem(chave, valor); } catch (e) { /* modo privado */ }
  }

  function diasRestantes(expiraMs, agoraMs) {
    if (!expiraMs || expiraMs <= agoraMs) return 0;
    return Math.ceil((expiraMs - agoraMs) / DIA_MS);
  }

  /* Estado atual neste aparelho.
     acesso: 'licenca' (código válido) | 'trial' (teste em andamento) |
             'novo' (teste ainda não começou) | 'vencido' (teste acabou) */
  function estado(agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var trialInicio = Number(ler(CHAVE_TRIAL)) || null;
    var trialExpira = trialInicio ? trialInicio + TRIAL_DIAS * DIA_MS : null;
    var licencaExpira = Number(ler(CHAVE_LICENCA)) || null;
    var licencaAtiva = !!licencaExpira && licencaExpira > agora;
    var trialAtivo = !!trialExpira && trialExpira > agora;
    var acesso = licencaAtiva ? 'licenca'
      : trialAtivo ? 'trial'
      : trialInicio ? 'vencido'
      : 'novo';
    return {
      acesso: acesso,
      trialInicio: trialInicio,
      trialExpira: trialExpira,
      trialAtivo: trialAtivo,
      diasRestantesTrial: diasRestantes(trialExpira, agora),
      licencaExpira: licencaExpira,
      licencaAtiva: licencaAtiva,
      diasRestantesLicenca: diasRestantes(licencaExpira, agora),
      diasRestantes: licencaAtiva ? diasRestantes(licencaExpira, agora)
        : trialAtivo ? diasRestantes(trialExpira, agora)
        : acesso === 'novo' ? TRIAL_DIAS : 0
    };
  }

  /* Marca o primeiro uso neste aparelho (só na primeira entrada no teste). */
  function iniciarTrialSeNovo(agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    if (!Number(ler(CHAVE_TRIAL))) gravar(CHAVE_TRIAL, String(agora));
    return estado(agora);
  }

  function formatarData(ms) {
    if (!ms) return '';
    return new Date(ms).toLocaleDateString('pt-BR');
  }

  function whatsappLink(dias) {
    var p = planoDe(dias || LICENCA_DIAS);
    var texto = 'Olá! Quero assinar o Hortifruti PDV no plano de ' + p.rotulo + ' por ' + p.preco +
      (p.desconto ? ' (' + p.desconto + '% de desconto)' : '') +
      '. Pode me passar a chave Pix? Após o pagamento, preciso do código de ativação desse plano.';
    return 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(texto);
  }

  /* Valida o código na nuvem. Retorna {ok, expira_em, msg}.
     Em caso de sucesso guarda a validade neste aparelho. */
  async function ativarCodigo(codigo) {
    var limpo = String(codigo || '').trim();
    if (!limpo) return { ok: false, msg: 'Digite o código de ativação recebido no WhatsApp.' };
    var resposta;
    try {
      resposta = await global.fetch(SUPABASE_URL + '/rest/v1/rpc/licenca_ativar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_PUBLISHABLE_KEY
        },
        body: JSON.stringify({ p_app: APP_ID, p_codigo: limpo })
      });
    } catch (e) {
      return { ok: false, msg: 'Sem conexão para validar o código. Confira a internet e tente novamente.' };
    }
    var dados = null;
    try { dados = await resposta.json(); } catch (e) { dados = null; }
    var resultado = Array.isArray(dados) ? dados[0] : dados;
    if (!resposta.ok || !resultado || resultado.ok !== true) {
      return {
        ok: false,
        msg: (resultado && resultado.msg) ||
          'Código inválido. Confira o código recebido no WhatsApp e tente novamente.'
      };
    }
    var expiraMs = Date.parse(resultado.expira_em);
    if (!expiraMs || expiraMs <= Date.now()) {
      return { ok: false, msg: (resultado && resultado.msg) || 'Este código já venceu. Peça um novo código no WhatsApp.' };
    }
    gravar(CHAVE_LICENCA, String(expiraMs));
    return { ok: true, expira_em: resultado.expira_em, expiraMs: expiraMs, msg: resultado.msg || 'Licença ativada!' };
  }

  global.HortiLicenca = {
    TRIAL_DIAS: TRIAL_DIAS,
    PRECO: PRECO,
    LICENCA_DIAS: LICENCA_DIAS,
    PLANOS: PLANOS,
    planoDe: planoDe,
    estado: estado,
    iniciarTrialSeNovo: iniciarTrialSeNovo,
    ativarCodigo: ativarCodigo,
    whatsappLink: whatsappLink,
    formatarData: formatarData
  };
})(typeof window !== 'undefined' ? window : globalThis);
