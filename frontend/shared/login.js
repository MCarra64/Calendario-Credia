(function () {
  const api = window.CrediaAPI;
  const form = document.getElementById('login-form');
  if (!api || !form) return;
  const message = document.getElementById('login-message');
  const submit = document.getElementById('login-submit');
  function showMessage(text, type) {
    message.textContent = text;
    message.className = 'notice mt-5 ' + (type === 'success' ? 'notice-success' : 'notice-error');
    message.hidden = false;
  }
  async function redirectIfAuthenticated() {
    if (!api.getToken()) return;
    try { await api.me(); window.location.href = '../credia_admin/code.html'; }
    catch { api.clearToken(); }
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const correo = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    submit.disabled = true; submit.textContent = 'Verificando...'; message.hidden = true;
    try {
      await api.login(correo, password);
      showMessage('Acceso correcto. Abriendo el panel...', 'success');
      window.location.href = '../credia_admin/code.html';
    } catch (error) { showMessage(error.message, 'error'); }
    finally { submit.disabled = false; submit.textContent = 'Ingresar al panel'; }
  });
  redirectIfAuthenticated();
})();
