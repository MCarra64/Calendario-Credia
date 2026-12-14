(function () {
  const config = window.CREDIA_CONFIG || {};
  const baseUrl = String(config.API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  const tokenKey = 'credia_admin_token';

  function getToken() {
    try { return window.sessionStorage.getItem(tokenKey); } catch { return null; }
  }

  function setToken(token) {
    window.sessionStorage.setItem(tokenKey, token);
  }

  function clearToken() {
    window.sessionStorage.removeItem(tokenKey);
  }

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const requestOptions = { method: options.method || 'GET', headers };
    if (options.body instanceof FormData) {
      requestOptions.body = options.body;
    } else if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      requestOptions.body = JSON.stringify(options.body);
    }
    if (options.auth !== false) {
      const token = getToken();
      if (token) headers.set('Authorization', 'Bearer ' + token);
    }

    let response;
    try {
      response = await fetch(baseUrl + path, requestOptions);
    } catch {
      throw new Error('No se pudo conectar con el servidor. Comprueba que el backend esté iniciado y que frontend/config.js apunte a la API correcta.');
    }

    let payload = {};
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => ({}));
    } else if (!response.ok) {
      payload = { error: 'El servidor devolvió una respuesta inesperada.' };
    }

    if (!response.ok) {
      if (response.status === 401 && options.auth !== false) clearToken();
      throw new Error((payload.error || 'No se pudo completar la solicitud.') + ' (HTTP ' + response.status + ')');
    }
    return payload;
  }

  async function uploadMedia(file) {
    const form = new FormData();
    form.append('archivo', file);
    return request('/api/admin/media', { method: 'POST', body: form });
  }

  window.CrediaAPI = Object.freeze({
    baseUrl,
    request,
    get: (path, options = {}) => request(path, options),
    post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
    patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
    uploadMedia,
    getToken,
    setToken,
    clearToken,
    async login(correo, password) {
      const result = await request('/api/auth/login', {
        method: 'POST',
        body: { correo, password },
        auth: false
      });
      setToken(result.token);
      return result;
    },
    async me() {
      return request('/api/auth/me');
    },
    logout() {
      clearToken();
      window.location.href = 'login.html';
    }
  });
})();
