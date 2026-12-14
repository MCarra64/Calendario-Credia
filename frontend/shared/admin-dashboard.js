(function () {
  const api = window.CrediaAPI;
  if (!api) return;
  const list = document.getElementById('events-list');
  const loading = document.getElementById('events-loading');
  const empty = document.getElementById('events-empty');
  const message = document.getElementById('dashboard-message');
  const search = document.getElementById('search-events');
  const status = document.getElementById('filter-status');
  const pagination = document.getElementById('pagination-info');
  const previous = document.getElementById('prev-page');
  const next = document.getElementById('next-page');
  let page = 1, totalPages = 1, searchTimer;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function showMessage(text, error = false) {
    message.textContent = text;
    message.className = 'notice mb-5 ' + (error ? 'notice-error' : 'notice-success');
    message.hidden = false;
  }
  function formatEventDate(dates) {
    if (!dates || !dates.length) return 'Sin fecha';
    const d = dates[0];
    if (d.tipo_recurrencia === 'ANUAL') return 'Cada ' + d.dia + ' de ' + new Date(2024, d.mes - 1, 1).toLocaleDateString('es-HN', { month: 'long' });
    const p = d.fecha_unica.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('es-HN', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function statusBadge(code, label) {
    const color = code === 'PUBLICADO' ? 'bg-verde-soft text-[#36540b]' : code === 'ARCHIVADO' ? 'bg-gris-claro text-light-on-surface-variant' : 'bg-celeste-soft text-light-primary';
    return el('span', 'inline-flex rounded-full px-3 py-1 text-[11px] font-bold ' + color, label);
  }
  async function loadProfile() {
    if (!api.getToken()) { window.location.href = '../credia_login/code.html'; return false; }
    try { const profile = await api.me(); document.getElementById('admin-user').textContent = profile.usuario.nombre_completo; return true; }
    catch { api.clearToken(); window.location.href = '../credia_login/code.html'; return false; }
  }
  function renderEvents(data) {
    list.replaceChildren();
    for (const event of data) {
      const row = el('article', 'flex flex-col gap-3 py-5 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between');
      const main = el('div', 'min-w-0 flex-1');
      const top = el('div', 'mb-2 flex flex-wrap items-center gap-2');
      top.append(statusBadge(event.estado_codigo, event.estado), el('span', 'text-xs text-light-on-surface-variant', event.categoria || 'Sin categoría'));
      main.append(top, el('h2', 'truncate text-base font-bold', event.titulo), el('p', 'mt-1 text-xs text-light-on-surface-variant', formatEventDate(event.fechas) + (event.ubicacion ? ' · ' + event.ubicacion : '')));
      const actions = el('div', 'flex shrink-0 flex-wrap gap-2');
      const edit = el('a', 'btn-secondary text-xs', 'Editar');
      edit.href = '../credia_crear_evento/code.html?id=' + encodeURIComponent(event.evento_id);
      actions.appendChild(edit);
      if (event.estado_codigo !== 'ARCHIVADO') {
        const archive = el('button', 'rounded-full border border-[#e7b7b7] px-4 py-2 text-xs font-semibold text-[#8F2020] hover:bg-[#FEECEC]', 'Archivar');
        archive.type = 'button';
        archive.addEventListener('click', async () => {
          if (!window.confirm('¿Archivar "' + event.titulo + '"? Dejará de aparecer en el calendario público.')) return;
          archive.disabled = true;
          try { await api.delete('/api/admin/events/' + event.evento_id); showMessage('El evento fue archivado.'); await loadEvents(); }
          catch (error) { showMessage(error.message, true); archive.disabled = false; }
        });
        actions.appendChild(archive);
      }
      row.append(main, actions);
      list.appendChild(row);
    }
    list.hidden = !data.length;
    empty.hidden = Boolean(data.length);
  }
  async function loadEvents() {
    loading.hidden = false; list.hidden = true; empty.hidden = true;
    try {
      const query = new URLSearchParams({ page: String(page), limit: '20', search: search.value.trim(), estado: status.value });
      const result = await api.get('/api/admin/events?' + query.toString());
      renderEvents(result.data || []);
      totalPages = result.pagination?.pages || 1;
      pagination.textContent = 'Página ' + page + ' de ' + totalPages + ' · ' + (result.pagination?.total || 0) + ' eventos';
      previous.disabled = page <= 1; next.disabled = page >= totalPages;
      previous.classList.toggle('opacity-40', previous.disabled); next.classList.toggle('opacity-40', next.disabled);
    } catch (error) { showMessage(error.message, true); }
    finally { loading.hidden = true; }
  }
  document.getElementById('logout-button').addEventListener('click', () => api.logout());
  document.getElementById('refresh-events').addEventListener('click', loadEvents);
  previous.addEventListener('click', () => { if (page > 1) { page -= 1; loadEvents(); } });
  next.addEventListener('click', () => { if (page < totalPages) { page += 1; loadEvents(); } });
  search.addEventListener('input', () => { window.clearTimeout(searchTimer); searchTimer = window.setTimeout(() => { page = 1; loadEvents(); }, 300); });
  status.addEventListener('change', () => { page = 1; loadEvents(); });
  loadProfile().then((ok) => { if (ok) loadEvents(); });
})();
