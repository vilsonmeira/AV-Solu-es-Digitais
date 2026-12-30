// Autenticação e controle de acesso do PDV HortiFruti
// Somente a chave publishable pode ficar no navegador.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://zeejleodbzmtvtowwhaq.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vMyY7rBOPp2blqEnrkRZJQ_NDuQ1btd';
  const pagina = location.pathname.split('/').pop() || 'index.html';
  const exigeGerente = ['master.html', 'usuarios.html', 'admin-senhas.html', 'clientes-pendentes.html', 'gerencial.html'].includes(pagina);
  const permissoesGestao = ['produtos','estoque','fechamento','relatorios','configuracoes'];
  const nomesPapeis = {gerente:'Gerente Master',operador:'Operador',vendedor:'Vendedor',financeiro:'Financeiro',estoquista:'Estoquista'};
  let cliente;
  let recoveryFormShown = false;

  const style = document.createElement('style');
  style.textContent = `
    #pdv-auth-screen{position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#102c18ee,#1d5128ee);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Arial,sans-serif}
    #pdv-auth-card{box-sizing:border-box;background:#fff;width:min(430px,100%);padding:30px;border-radius:18px;box-shadow:0 18px 55px #0005}
    #pdv-auth-card h2{margin:0 0 8px;color:#205c28;font-size:25px}
    #pdv-auth-card p{color:#526052;line-height:1.5}
    #pdv-auth-card .pdv-auth-tag{display:inline-block;background:#e8f5e9;color:#205c28;padding:6px 10px;border-radius:20px;font-size:12px;font-weight:700;margin-bottom:15px}
    #pdv-auth-card label{display:block;font-weight:700;margin:15px 0 6px;color:#263326}
    #pdv-auth-card input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #ccd5cc;border-radius:9px;font-size:17px}
    #pdv-auth-card input:focus{outline:2px solid #81c784;border-color:#2e7d32}
    #pdv-auth-card button{width:100%;padding:13px;margin-top:16px;border:0;border-radius:9px;background:#2e7d32;color:#fff;font-weight:700;font-size:16px;cursor:pointer}
    #pdv-auth-card button:disabled{opacity:.65;cursor:wait}
    #pdv-auth-error{color:#b3261e;min-height:22px;font-size:14px;margin-top:8px}
    #pdv-auth-card a{color:#246b2b;font-weight:600}
    #pdv-auth-user{position:fixed;right:12px;top:12px;z-index:9998;background:#fff;padding:8px 10px;border-radius:8px;box-shadow:0 2px 8px #0002;font:12px Arial;display:flex;gap:8px;align-items:center}
    #pdv-auth-user button,#pdv-auth-user a{border:0;background:#e8f5e9;color:#205c25;border-radius:6px;padding:6px 9px;cursor:pointer;text-decoration:none}
    #pdv-auth-card .pdv-demo-separador{display:flex;align-items:center;gap:10px;margin:20px 0 4px;color:#8a978a;font-size:12px}
    #pdv-auth-card .pdv-demo-separador::before,#pdv-auth-card .pdv-demo-separador::after{content:'';flex:1;border-top:1px solid #e0e8e0}
    #pdv-auth-card #pdv-demo-btn{background:#fff;color:#205c28;border:2px solid #2e7d32}
    #pdv-auth-card #pdv-demo-info{text-align:center;font-size:13px;margin:10px 0 0}
    #pdv-auth-card .pdv-licenca-preco{font-size:30px;font-weight:800;color:#205c28;margin:6px 0}
    #pdv-auth-card .pdv-licenca-whats{display:block;text-align:center;background:#25d366;color:#fff;font-weight:700;font-size:16px;padding:13px;border-radius:9px;text-decoration:none;margin-top:14px}
    #pdv-auth-card .pdv-licenca-voltar{background:#e8f5e9;color:#205c28}
    #pdv-demo-banner{position:sticky;top:0;z-index:9997;background:#fff3cd;color:#664d03;border-bottom:2px solid #ffecb5;padding:10px 14px;font:600 14px Arial,sans-serif;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center}
    #pdv-demo-banner button{border:0;background:#664d03;color:#fff;border-radius:6px;padding:6px 12px;cursor:pointer;font-weight:700}
  `;
  document.head.appendChild(style);

  const tela = document.createElement('div');
  tela.id = 'pdv-auth-screen';
  const titulo = exigeGerente ? 'Acesso do Gerente Master' : 'Acesso ao HortiFruti PDV';
  const descricao = exigeGerente
    ? 'Entre com o e-mail e a senha da conta de gerente autorizada.'
    : 'Entre com seu e-mail e senha cadastrados no sistema.';
  tela.innerHTML = `<section id="pdv-auth-card" role="dialog" aria-modal="true" aria-labelledby="pdv-auth-title">
    <div class="pdv-auth-tag">${exigeGerente ? '🔐 ÁREA ADMINISTRATIVA' : '🍉 PONTO DE VENDA'}</div>
    <h2 id="pdv-auth-title">${titulo}</h2>
    <p>${descricao}</p>
    <form id="pdv-auth-form" novalidate>
      <label for="pdv-auth-cpf">E-mail do usuário</label>
      <input id="pdv-auth-cpf" type="email" autocomplete="username" placeholder="seu@email.com" required>
      <label for="pdv-auth-password">Senha</label>
      <input id="pdv-auth-password" type="password" autocomplete="current-password" required>
      <div id="pdv-auth-error" role="alert" aria-live="polite"></div>
      <button id="pdv-auth-submit" type="submit">${exigeGerente ? 'Entrar como gerente' : 'Entrar no PDV'}</button>
      <p style="text-align:center;margin:16px 0 0"><a href="primeiro-acesso.html">Acesso liberado pelo administrador</a></p>
      <button id="pdv-forgot-btn" type="button" style="background:#e8f5e9;color:#205c28">Esqueci minha senha</button>
      <a href="https://wa.me/5511910592208?text=Ol%C3%A1%21%20Esqueci%20minha%20senha%20do%20Hortifruti%20PDV.%20Pode%20me%20ajudar%20a%20redefinir%2C%20por%20favor%3F" target="_blank" rel="noopener" style="display:block;text-align:center;background:#25d366;color:#06351b;font-weight:700;padding:13px;border-radius:9px;text-decoration:none;margin-top:10px">💬 Pedir ajuda no WhatsApp</a>
    </form>
    ${exigeGerente ? '' : `
    <div class="pdv-demo-separador">ainda não é cliente?</div>
    <button id="pdv-demo-btn" type="button">🧪 Entrar como teste (7 dias grátis)</button>
    <p id="pdv-demo-info" role="status"></p>`}
  </section>`;
  document.body.appendChild(tela);

  const erro = document.getElementById('pdv-auth-error');
  const submit = document.getElementById('pdv-auth-submit');
  const mostrarErro = (mensagem) => { const alvo = document.getElementById('pdv-auth-error'); if (alvo) alvo.textContent = mensagem || ''; };

  // ===== MODO DEMONSTRAÇÃO + LICENÇA (não afeta o login real) =====
  function textoPrazoDemo(estadoLicenca) {
    if (estadoLicenca.acesso === 'licenca') {
      return 'Licença ativa até ' + window.HortiLicenca.formatarData(estadoLicenca.licencaExpira) +
        ' (' + estadoLicenca.diasRestantesLicenca + (estadoLicenca.diasRestantesLicenca === 1 ? ' dia restante' : ' dias restantes') + ').';
    }
    if (estadoLicenca.acesso === 'trial') {
      return 'Teste grátis: ' + estadoLicenca.diasRestantesTrial +
        (estadoLicenca.diasRestantesTrial === 1 ? ' dia restante' : ' dias restantes') + ' neste aparelho.';
    }
    if (estadoLicenca.acesso === 'vencido') return 'Período de teste encerrado neste aparelho.';
    return '7 dias grátis neste aparelho, sem cadastro.';
  }

  function atualizarInfoDemo() {
    const info = document.getElementById('pdv-demo-info');
    if (!info || !window.HortiLicenca) return;
    const estadoLicenca = window.HortiLicenca.estado();
    info.textContent = estadoLicenca.acesso === 'vencido'
      ? 'Seu teste de 7 dias acabou. Toque no botão para continuar por R$ 5,00/30 dias.'
      : textoPrazoDemo(estadoLicenca) + ' Produtos de exemplo e venda simulada, sem gravar nada na nuvem.';
  }

  function liberarDemo() {
    const estadoLicenca = window.HortiLicenca.estado();
    window.pdvDemo = true;
    // Sem cliente Supabase: nenhum módulo consegue gravar na nuvem no teste.
    window.pdvAuth = { user: { email: 'teste' }, papel: 'teste', demo: true, permissoes: { vendas: true }, supabase: null };
    tela.remove();
    const banner = document.createElement('div');
    banner.id = 'pdv-demo-banner';
    const texto = document.createElement('span');
    texto.textContent = '🧪 MODO DEMONSTRAÇÃO — produtos de exemplo e venda simulada (nada é gravado na nuvem). ' + textoPrazoDemo(estadoLicenca);
    const sair = document.createElement('button');
    sair.type = 'button';
    sair.textContent = 'Sair do teste';
    sair.addEventListener('click', () => location.replace(location.pathname + location.search));
    banner.append(texto, sair);
    document.body.prepend(banner);
    // Esconde o que é da loja real: gerencial, importação, preços e cliente/QR.
    document.querySelectorAll('.navegacao, .importar-planilha, #painel-cliente-pdv, #intel-mercado')
      .forEach(el => { el.style.display = 'none'; });
    window.dispatchEvent(new CustomEvent('pdv-demo-ready', { detail: estadoLicenca }));
  }

  function mostrarTelaLicenca() {
    const card = document.getElementById('pdv-auth-card');
    if (!card) return;
    card.innerHTML = `
      <div class="pdv-auth-tag">⏰ TESTE DE 7 DIAS ENCERRADO</div>
      <h2>Continue usando o Hortifruti PDV</h2>
      <label for="pdv-plano">Escolha o plano (quanto maior, maior o desconto)</label>
      <select id="pdv-plano" style="width:100%;padding:12px;border-radius:10px;margin:6px 0 10px">${window.HortiLicenca.PLANOS.map(p => `<option value="${p.dias}">${p.rotulo} — ${p.preco}${p.desconto ? ` (${p.desconto}% de desconto, economize ${p.economia})` : ' (sem desconto)'}</option>`).join('')}</select>
      <p class="pdv-licenca-preco" id="pdv-plano-preco">R$ 5,00 <small style="font-size:15px;font-weight:600">/ 30 dias</small></p>
      <p>1️⃣ Faça o Pix do plano escolhido e peça seu código de ativação no WhatsApp (a mensagem já vai pronta).<br>
      2️⃣ Digite o código recebido abaixo para liberar o período contratado neste aparelho.</p>
      <a class="pdv-licenca-whats" id="pdv-plano-wa" href="${window.HortiLicenca.whatsappLink(30)}" target="_blank" rel="noopener">💬 Pedir código no WhatsApp (Pix R$ 5,00)</a>
      <form id="pdv-licenca-form" novalidate>
        <label for="pdv-licenca-codigo">Código de ativação</label>
        <input id="pdv-licenca-codigo" type="text" autocomplete="off" autocapitalize="characters" placeholder="Digite o código recebido">
        <div id="pdv-auth-error" role="alert" aria-live="polite"></div>
        <button id="pdv-licenca-ativar" type="submit">Ativar licença</button>
      </form>
      <button class="pdv-licenca-voltar" id="pdv-licenca-voltar" type="button">Voltar ao login da loja</button>`;
    document.getElementById('pdv-licenca-voltar').addEventListener('click', () => location.reload());
    document.getElementById('pdv-plano').addEventListener('change', (event) => {
      const p = window.HortiLicenca.planoDe(event.target.value);
      document.getElementById('pdv-plano-preco').innerHTML = p.preco + ' <small style="font-size:15px;font-weight:600">/ ' + p.rotulo + (p.desconto ? ' · ' + p.desconto + '% de desconto' : '') + '</small>';
      const wa = document.getElementById('pdv-plano-wa');
      wa.href = window.HortiLicenca.whatsappLink(p.dias);
      wa.textContent = '💬 Pedir código no WhatsApp (Pix ' + p.preco + ')';
      document.getElementById('pdv-licenca-ativar').textContent = 'Ativar licença de ' + p.rotulo;
    });
    document.getElementById('pdv-licenca-codigo').focus();
    document.getElementById('pdv-licenca-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const botao = document.getElementById('pdv-licenca-ativar');
      const codigo = document.getElementById('pdv-licenca-codigo').value;
      mostrarErro('');
      botao.disabled = true;
      botao.textContent = 'Validando código...';
      const resultado = await window.HortiLicenca.ativarCodigo(codigo);
      if (!resultado.ok) {
        mostrarErro(resultado.msg);
        botao.disabled = false;
        botao.textContent = 'Ativar licença';
        return;
      }
      liberarDemo();
    });
  }

  function entrarDemo() {
    if (!window.HortiLicenca) { mostrarErro('O módulo de licença não carregou. Atualize a página e tente novamente.'); return; }
    const estadoLicenca = window.HortiLicenca.estado();
    if (estadoLicenca.acesso === 'vencido') { mostrarTelaLicenca(); return; }
    window.HortiLicenca.iniciarTrialSeNovo();
    liberarDemo();
  }

  document.getElementById('pdv-demo-btn')?.addEventListener('click', entrarDemo);
  atualizarInfoDemo();

  function cpfValido(valor) {
    const cpf = String(valor).replace(/\D/g, '');
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    const calc = (base, peso) => {
      let soma = 0;
      for (const digito of base) soma += Number(digito) * peso--;
      const resto = (soma * 10) % 11;
      return (resto === 10 ? 0 : resto);
    };
    return calc(cpf.slice(0, 9), 10) === Number(cpf[9]) &&
      calc(cpf.slice(0, 10), 11) === Number(cpf[10]);
  }

  async function cpfParaEmail(valor) {
    const cpf = String(valor).replace(/\D/g, '');
    const bytes = new TextEncoder().encode('hortifruti-pdv-cpf:' + cpf);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    return 'cpf-' + hex + '@login.hortifruti.com';
  }

  function mostrarFormularioNovaSenha() {
    if (recoveryFormShown) return;
    recoveryFormShown = true;
    const card = document.getElementById('pdv-auth-card');
    card.innerHTML = `
      <div class="pdv-auth-tag">🔐 SEGURANÇA DA CONTA</div>
      <h2>Definir nova senha</h2>
      <p>Crie uma senha nova para acessar o HortiFruti PDV.</p>
      <form id="pdv-auth-reset-form">
        <label for="pdv-auth-new-password">Nova senha</label>
        <input id="pdv-auth-new-password" type="password" autocomplete="new-password" minlength="10" required>
        <label for="pdv-auth-confirm-password">Confirmar nova senha</label>
        <input id="pdv-auth-confirm-password" type="password" autocomplete="new-password" minlength="10" required>
        <div id="pdv-auth-error" role="alert"></div>
        <button id="pdv-auth-reset-submit" type="submit">Salvar nova senha</button>
      </form>`;
    document.getElementById('pdv-auth-reset-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const senha = document.getElementById('pdv-auth-new-password').value;
      const confirmacao = document.getElementById('pdv-auth-confirm-password').value;
      const msg = document.getElementById('pdv-auth-error');
      const botao = document.getElementById('pdv-auth-reset-submit');
      if (senha.length < 10) { msg.textContent = 'A senha deve ter pelo menos 10 caracteres.'; return; }
      if (senha !== confirmacao) { msg.textContent = 'As senhas não coincidem.'; return; }
      botao.disabled = true;
      botao.textContent = 'Salvando...';
      const { error } = await cliente.auth.updateUser({ password: senha });
      if (error) {
        msg.textContent = 'Não foi possível atualizar a senha. Tente novamente.';
        botao.disabled = false;
        botao.textContent = 'Salvar nova senha';
        return;
      }
      await cliente.auth.signOut();
      history.replaceState(null, document.title, location.pathname + location.search);
      card.innerHTML = '<h2>Senha atualizada</h2><p>Sua senha foi alterada. Entre novamente com e-mail e senha.</p><button id="pdv-auth-back-login" type="button">Voltar ao login</button>';
      document.getElementById('pdv-auth-back-login').addEventListener('click', () => location.reload());
    });
  }

  function liberar(user, papel, nomePerfil, permissoes = {}) {
    if (window.pdvDemo) return; // teste já entrou: não mistura com a sessão real
    tela.remove();
    const faixa = document.createElement('div');
    faixa.id = 'pdv-auth-user';
    const nome = document.createElement('span');
    nome.textContent = (nomePerfil || user.user_metadata?.nome || 'Usuário') + ' · ' + (nomesPapeis[papel] || 'Operador');
    if (papel === 'gerente') {
      const master = document.createElement('a');
      master.href = 'master.html';
      master.textContent = 'Painel Master';
      faixa.appendChild(master);
      const senhas = document.createElement('a');
      senhas.href = 'admin-senhas.html';
      senhas.textContent = 'Senhas';
      faixa.appendChild(senhas);
    }
    const sair = document.createElement('button');
    sair.type = 'button';
    sair.textContent = 'Sair';
    sair.addEventListener('click', async () => {
      if (sair.disabled) return;
      sair.disabled = true;
      sair.textContent = 'Saindo...';
      try {
        // Encerra a sessão somente neste navegador/dispositivo e limpa o estado local.
        const { error } = await cliente.auth.signOut({ scope: 'local' });
        if (error) throw error;
        window.pdvAuth = null;
        faixa.remove();
        // Recarrega a página protegida: sem sessão, o formulário de login será exibido.
        location.replace(location.pathname + location.search);
      } catch (error) {
        console.error('Falha ao encerrar sessão do PDV:', error);
        alert('Não foi possível encerrar a sessão. Verifique a conexão e tente novamente.');
        sair.disabled = false;
        sair.textContent = 'Sair';
      }
    });
    faixa.append(nome, sair);
    document.body.appendChild(faixa);
    window.pdvAuth = { user, papel, permissoes: papel === 'gerente' ? Object.fromEntries(['vendas','produtos','estoque','fechamento','relatorios','configuracoes','usuarios'].map(k => [k,true])) : permissoes, supabase: cliente };
    window.dispatchEvent(new CustomEvent('pdv-auth-ready', { detail: window.pdvAuth }));
    document.querySelectorAll('a[href="usuarios.html"]').forEach(link => { if (papel !== 'gerente') link.style.display = 'none'; });
    document.querySelectorAll('a[href="index.html"]').forEach(link => { if (papel !== 'gerente' && permissoes.vendas !== true) link.style.display = 'none'; });
    document.querySelectorAll('a[href="vendas.html"]').forEach(link => { if (papel !== 'gerente' && permissoes.relatorios !== true) link.style.display = 'none'; });
    if (pagina === 'gestao.html' && papel !== 'gerente') {
      document.querySelectorAll('.aba-btn[data-aba]').forEach(btn => {
        const aba = btn.dataset.aba;
        const chave = ({'visao-geral':'relatorios','produtos':'produtos','estoque':'estoque','calendario':'fechamento','configuracoes':'configuracoes','etiquetas':'produtos'})[aba];
        if (chave && !permissoes[chave]) btn.style.display = 'none';
      });
      document.querySelectorAll('.aba').forEach(section => {
        const chave = ({'visao-geral':'relatorios','produtos':'produtos','estoque':'estoque','calendario':'fechamento','configuracoes':'configuracoes','etiquetas':'produtos'})[section.id];
        if (chave && !permissoes[chave]) section.remove();
      });
      const primeiro = document.querySelector('.aba-btn[data-aba]:not([style*="display: none"])');
      if (primeiro) { document.querySelectorAll('.aba').forEach(x=>x.classList.remove('ativa')); document.querySelectorAll('.aba-btn').forEach(x=>x.classList.remove('ativo')); primeiro.classList.add('ativo'); document.getElementById(primeiro.dataset.aba)?.classList.add('ativa'); }
    }
  }

  async function validarAcesso(user) {
    const { data: membro, error } = await cliente.from('hortifruti_members')
      .select('id,display_name,role,active,permissions')
      .eq('auth_user_id', user.id).maybeSingle();
    const data = membro ? {id:membro.id,nome:membro.display_name,email:user.email,papel:membro.role,perfil:membro.role,ativo:membro.active,permissoes:(membro.permissions&&Object.keys(membro.permissions).length?membro.permissions:{vendas:true})} : null;
    if (error) throw new Error('Não foi possível consultar seu perfil. Verifique as permissões da tabela de perfis.');
    if (!data) throw new Error('Esta conta ainda não possui perfil cadastrado. Configure o gerente master ou peça ao gerente para vinculá-la.');
    if (data.email && user.email && data.email.toLowerCase() !== user.email.toLowerCase()) {
      throw new Error('O e-mail interno do perfil não corresponde à conta autenticada. Solicite a correção ao administrador.');
    }
    if (data.papel && data.perfil && data.papel !== data.perfil) {
      throw new Error('O cadastro possui divergência entre papel e perfil. Solicite a correção ao administrador.');
    }
    const papel = data.papel || data.perfil;
    if (!['gerente', 'operador', 'vendedor', 'financeiro', 'estoquista'].includes(papel)) throw new Error('Seu usuário não possui um perfil válido.');
    if (data.ativo !== true) throw new Error('Este usuário está inativo. Solicite ao gerente a reativação do acesso.');
    const permissoes = data.permissoes || {vendas:true};
    if (exigeGerente && papel !== 'gerente') throw new Error('Esta área é exclusiva do Gerente Master.');
    if (pagina === 'gestao.html' && papel !== 'gerente' && !permissoesGestao.some(k => permissoes[k] === true)) throw new Error('Seu usuário não possui permissões para acessar a Gestão.');
    if (pagina === 'index.html' && papel !== 'gerente' && permissoes.vendas !== true) throw new Error('Seu usuário não possui permissão para realizar vendas.');
    if (pagina === 'vendas.html' && papel !== 'gerente' && permissoes.relatorios !== true) throw new Error('Seu usuário não possui permissão para consultar vendas e relatórios.');
    liberar(user, papel, data.nome, permissoes);
    return true;
  }

  async function iniciar() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      mostrarErro('O serviço de autenticação não carregou. Confira a conexão e atualize a página.');
      return;
    }
    cliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    cliente.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setTimeout(mostrarFormularioNovaSenha, 0);
    });
    const { data, error } = await cliente.auth.getSession();
    if (error) { mostrarErro('Erro ao verificar a sessão. Atualize a página e tente novamente.'); return; }

    const retorno = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (retorno.get('type') === 'recovery') { mostrarFormularioNovaSenha(); return; }
    if (retorno.get('error') || retorno.get('error_code')) {
      mostrarErro(retorno.get('error_code') === 'otp_expired'
        ? 'O link de recuperação expirou. Entre com CPF e senha ou solicite um novo link.'
        : 'Não foi possível validar o link. Entre com e-mail e senha.');
      history.replaceState(null, document.title, location.pathname + location.search);
    }

    if (data.session) {
      try { await validarAcesso(data.session.user); }
      catch (e) { await cliente.auth.signOut(); mostrarErro(e.message || 'Não foi possível validar seu perfil.'); }
    } else {
      document.getElementById('pdv-auth-cpf').focus();
    }

    document.getElementById('pdv-forgot-btn')?.addEventListener('click', async () => {
      const email = document.getElementById('pdv-auth-cpf').value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { mostrarErro('Digite seu e-mail acima e toque em “Esqueci minha senha” para receber o link de redefinição.'); document.getElementById('pdv-auth-cpf').focus(); return; }
      const btn = document.getElementById('pdv-forgot-btn');
      btn.disabled = true;
      try { await cliente.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); } catch (e) {}
      btn.disabled = false;
      mostrarErro('Se o e-mail estiver cadastrado, enviamos um link para redefinir a senha. Confira sua caixa de entrada e o spam.');
    });
    document.getElementById('pdv-auth-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      submit.disabled = true;
      submit.textContent = 'Verificando...';
      mostrarErro('');
      try {
        const email = document.getElementById('pdv-auth-cpf').value.trim().toLowerCase();
        const password = document.getElementById('pdv-auth-password').value;
        if (!exigeGerente && email === 'teste' && password === 'teste') { entrarDemo(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Digite um e-mail válido.');
        if (!password) throw new Error('Digite sua senha.');
        const { data: login, error: loginError } = await cliente.auth.signInWithPassword({ email, password });
        if (loginError) {
          const detalhe = String(loginError.message || '').toLowerCase();
          if (detalhe.includes('too many requests') || detalhe.includes('rate limit')) {
            throw new Error('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
          }
          throw new Error('E-mail ou senha incorretos. Confira os dados e tente novamente.');
        }
        await validarAcesso(login.user);
      } catch (e) {
        mostrarErro(e.message || 'Não foi possível entrar. Tente novamente.');
      } finally {
        submit.disabled = false;
        submit.textContent = exigeGerente ? 'Entrar como gerente' : 'Entrar no PDV';
      }
    });
  }

  iniciar().catch(() => mostrarErro('Falha ao iniciar a autenticação. Atualize a página e tente novamente.'));
})();
