(() => {
  'use strict';
  // Mesmo projeto ativo usado pelo login (auth.js). O projeto antigo do
  // HortiFruti está pausado; chamar a função dele gerava "Failed to fetch".
  const SUPABASE_URL = 'https://zeejleodbzmtvtowwhaq.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vMyY7rBOPp2blqEnrkRZJQ_NDuQ1btd';
  const form = document.getElementById('pdv-first-setup');
  const intro = document.getElementById('setup-intro');
  const result = document.getElementById('setup-result');
  const msg = document.getElementById('setup-msg');

  function mostrarJaConfigurado() {
    form.hidden = true;
    intro.textContent = 'O gerente master já está configurado neste sistema.';
    result.innerHTML = '<h2>✅ Gerente já cadastrado</h2>' +
      '<p>Não é preciso criar outro gerente nem digitar CPF aqui. ' +
      'Entre no PDV com o e-mail e a senha já cadastrados. ' +
      'Se esqueceu a senha, use “Esqueci minha senha” na tela de login.</p>' +
      '<p><a href="index.html">Ir para o login</a></p>';
  }

  async function verificarGerente() {
    try {
      const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/hortifruti_has_manager', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_PUBLISHABLE_KEY
        },
        body: '{}'
      });
      if (!response.ok) throw new Error('verificacao');
      const hasManager = await response.json();
      if (hasManager === true) { mostrarJaConfigurado(); return; }
      intro.textContent = 'Crie a conta principal do HortiFruti PDV. Este cadastro só poderá ser concluído uma vez, enquanto o sistema ainda não tiver usuários.';
      form.hidden = false;
    } catch (error) {
      form.hidden = true;
      intro.textContent = 'Não foi possível verificar a configuração agora.';
      result.innerHTML = '<p>Confira sua conexão e tente novamente. ' +
        'Se você já tem cadastro, volte ao login e entre com e-mail e senha.</p>' +
        '<p><a href="index.html">Ir para o login</a></p>';
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // Sem função de criação no projeto ativo, não enviar CPF/senha para o
    // projeto antigo pausado. A criação inicial é feita pelo administrador.
    msg.textContent = 'A criação do primeiro gerente é concluída pelo administrador do sistema. Se você já foi cadastrado, volte ao login.';
  });

  verificarGerente();
})();
