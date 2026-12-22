(function () {
  const api = window.CrediaAPI;
  if (!api) return;
  const $ = id => document.getElementById(id);
  const search = $('search-events'), status = $('filter-status'), category = $('filter-category');
  const from = $('filter-from'), to = $('filter-to'), order = $('filter-order'), limit = $('filter-limit');
  const list = $('events-list'), message = $('dashboard-message');
  const filters = [search,status,category,from,to,order,limit];
  let page = 1, totalPages = 1, searchTimer, requestId = 0, profile, users = [], usersRequest = 0;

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
  function badge(code, label) {
    const node = el('span','admin-badge',label);
    node.dataset.state = code;
    return node;
  }
  function formatDate(d) {
    if (d.tipo_recurrencia === 'ANUAL') {
      const date = d.dia + ' de ' + new Date(2024,d.mes-1,1).toLocaleDateString('es-HN',{month:'long'});
      const years = [d.anio_inicio ? 'desde ' + d.anio_inicio : '',d.anio_fin ? 'hasta ' + d.anio_fin : ''].filter(Boolean).join(' ');
      return 'Cada ' + date + (years ? ' (' + years + ')' : '');
    }
    if (!d.fecha_unica) return 'Sin fecha';
    const [y,m,day] = d.fecha_unica.split('-').map(Number);
    return new Date(y,m-1,day).toLocaleDateString('es-HN',{day:'numeric',month:'long',year:'numeric'});
  }
  function isAdmin(u) { return u.roles?.some(r => r.codigo === 'ADMINISTRADOR'); }
  async function loadProfile() {
    if (!api.getToken()) { location.href = 'login.html'; return false; }
    try {
      profile = (await api.me()).usuario;
      if (!profile.roles?.some(r => ['ADMINISTRADOR','EDITOR'].includes(r.codigo))) { api.logout(); return false; }
      $('admin-user').textContent = profile.nombre_completo + ' · ' + (isAdmin(profile) ? 'Administrador' : 'Editor');
      document.querySelector('[data-panel="users"]').hidden = !isAdmin(profile);
      return true;
    } catch(error) { showMessage(error.message,true); if (!api.getToken()) location.href='login.html'; return false; }
  }
  function selectPanel(panel) {
    if (panel === 'users' && !isAdmin(profile)) return;
    for (const button of document.querySelectorAll('[data-panel]')) button.setAttribute('aria-pressed',String(button.dataset.panel === panel));
    $('panel-events').hidden = panel !== 'events';
    $('panel-users').hidden = panel !== 'users';
    $('create-event').hidden = panel !== 'events';
    message.hidden = true;
    if (panel === 'users') loadUsers();
    else loadEvents();
  }
  function action(label, handler) {
    const btn = el('button','btn-secondary text-xs',label);
    btn.type = 'button';
    btn.addEventListener('click',handler);
    return btn;
  }
  function link(label,href) { const a = el('a','btn-secondary text-xs',label); a.href = href; return a; }
  function renderEvents(data) {
    list.replaceChildren();
    for (const event of data) {
      const row = el('article','flex flex-col gap-3 md:flex-row md:items-center md:justify-between');
      const identity = el('div','flex items-center gap-3 min-w-0 flex-1');
      const thumbnail = el('div','admin-event-thumb','Sin foto');
      if (event.portada_url && /^https?:\/\//i.test(event.portada_url)) {
        const img = el('img','admin-event-thumb');
        img.src = event.portada_url; img.alt = ''; img.loading = 'lazy';
        img.addEventListener('error',()=>img.replaceWith(thumbnail),{once:true});
        identity.append(img);
      } else identity.append(thumbnail);
      const main = el('div','min-w-0 flex-1');
      const top = el('div','mb-1 flex flex-wrap items-center gap-2');
      top.append(badge(event.estado_codigo,event.estado),el('span','text-xs admin-muted',event.categoria || 'Sin categoría'));
      const dates = (event.fechas || []).map(formatDate).join(' · ') || 'Sin fecha';
      main.append(top,el('h2','text-base font-bold break-words',event.titulo),el('p','mt-1 text-xs admin-muted',dates + (event.ubicacion ? ' · ' + event.ubicacion : '')));
      identity.append(main);
      const actions = el('div','flex shrink-0 flex-wrap gap-2');
      actions.append(link('Editar','crear-actividad.html?id=' + encodeURIComponent(event.evento_id)));
      if (event.estado_codigo === 'PUBLICADO') {
        const view = link('Ver publicado','detalle-actividad.html?slug=' + encodeURIComponent(event.slug));
        view.target='_blank'; view.rel='noopener noreferrer'; actions.append(view);
      }
      const archived = event.estado_codigo === 'ARCHIVADO';
      actions.append(action(archived ? 'Restaurar borrador' : 'Archivar',async e => {
        if (!window.confirm(archived ? '¿Restaurar este evento como borrador?' : '¿Archivar "' + event.titulo + '"? Dejará de aparecer en el calendario público.')) return;
        const button = e.currentTarget; button.disabled=true;
        try {
          if (archived) await api.patch('/api/admin/events/' + event.evento_id + '/publication',{estado_codigo:'BORRADOR'});
          else await api.delete('/api/admin/events/' + event.evento_id);
          showMessage(archived ? 'Evento restaurado como borrador.' : 'Evento archivado.');
          await loadEvents();
        } catch(error) { showMessage(error.message,true); button.disabled=false; }
      }));
      row.append(identity,actions); list.append(row);
    }
    list.hidden = !data.length;
    $('events-empty').hidden = !!data.length;
    const filtered = !!(search.value.trim() || status.value || category.value || from.value || to.value);
    $('empty-title').textContent = filtered ? 'No hay coincidencias' : 'Todavía no hay eventos';
    $('empty-text').textContent = filtered ? 'Cambia o limpia los filtros.' : 'Crea un evento para comenzar.';
  }
  async function loadEvents() {
    const id = ++requestId;
    $('events-loading').hidden=false; list.hidden=true; $('events-empty').hidden=true;
    $('prev-page').disabled=true; $('next-page').disabled=true;
    $('pagination-info').textContent='';
    try {
      if (from.value && to.value && from.value > to.value) throw new Error('La fecha inicial no puede ser posterior a la final.');
      const query = new URLSearchParams({page:String(page),limit:limit.value,search:search.value.trim(),estado:status.value,categoria:category.value,desde:from.value,hasta:to.value,orden:order.value});
      const result = await api.get('/api/admin/events?' + query);
      if (id !== requestId) return;
      totalPages = Math.max(1,Number(result.pagination?.pages || 0));
      if (page > totalPages) { page=totalPages; return loadEvents(); }
      renderEvents(result.data || []);
      const counts = result.resumen || {};
      for (const [key,code] of [['published','PUBLICADO'],['draft','BORRADOR'],['archived','ARCHIVADO']]) $('stat-' + key).textContent = counts[code] ?? '—';
      $('stat-total').textContent = result.resumen ? Object.values(counts).reduce((a,b)=>a+Number(b),0) : '—';
      $('pagination-info').textContent = 'Página ' + page + ' de ' + totalPages + ' · ' + (result.pagination?.total || 0) + ' resultados';
      $('prev-page').disabled=page<=1; $('next-page').disabled=page>=totalPages;
    } catch(error) { if (id === requestId) showMessage(error.message,true); }
    finally { if (id === requestId) $('events-loading').hidden=true; }
  }
  function updateFilter() {
    clearTimeout(searchTimer); page=1; message.hidden=true;
    for(const btn of document.querySelectorAll('[data-status]')) btn.setAttribute('aria-pressed',String(btn.dataset.status===status.value));
    loadEvents();
  }
  async function loadCategories() {
    try {
      const result = await api.get('/api/admin/catalogs');
      for(const c of result.data?.categorias || []) { const opt=el('option','',c.nombre); opt.value=c.categoria_id; category.append(opt); }
    } catch(error) { showMessage(error.message,true); }
  }

  function renderUsers() {
    const target=$('users-list'), term=$('search-users').value.trim().toLocaleLowerCase('es');
    target.replaceChildren();
    const visible=users.filter(u=>[u.nombre_completo,u.correo].some(v=>String(v).toLocaleLowerCase('es').includes(term)));
    $('users-empty').hidden=!!visible.length;
    for(const u of visible) {
      const self=String(u.usuario_id)===String(profile.usuario_id);
      const row=el('article','flex flex-wrap items-center justify-between gap-3');
      const info=el('div','min-w-0 flex-1');
      const badges=el('div','flex gap-1 flex-wrap mb-1');
      badges.append(badge(u.activo?'ACTIVO':'INACTIVO',u.activo?'Activa':'Inactiva'));
      for(const role of u.roles || []) badges.append(badge('',role.nombre || role.codigo));
      if(self) badges.append(badge('','Tu cuenta'));
      info.append(badges,el('h3','font-bold break-words',u.nombre_completo),el('p','text-xs admin-muted break-all',u.correo)); row.append(info);
      if(!self && (!isAdmin(u) || !u.activo)) {
        const active=!u.activo;
        row.append(action(active?'Activar':'Desactivar',async e=>{
          if(!window.confirm((active?'¿Activar':'¿Desactivar')+' la cuenta de '+u.nombre_completo+'?')) return;
          const button=e.currentTarget;button.disabled=true;
          try { await api.patch('/api/admin/users/'+u.usuario_id,{activo:active});showMessage(active?'Cuenta activada.':'Cuenta desactivada.');await loadUsers(); }
          catch(error){showMessage(error.message,true);button.disabled=false;}
        }));
      }
      target.append(row);
    }
  }
  async function loadUsers() {
    if(!isAdmin(profile)) return;
    const id=++usersRequest; $('users-loading').hidden=false; $('users-empty').hidden=true;
    try { const result=await api.get('/api/admin/users'); if(id!==usersRequest)return; users=result.data||[];renderUsers(); }
    catch(error){if(id===usersRequest)showMessage(error.message,true);}
    finally{if(id===usersRequest)$('users-loading').hidden=true;}
  }
  const form=$('create-user-form');
  form.addEventListener('submit',async e=>{
    e.preventDefault(); if(!isAdmin(profile))return;
    const values=Object.fromEntries(new FormData(form));
    if(values.password!==values.confirm_password){showMessage('Las contraseñas no coinciden.',true);return;}
    if(new TextEncoder().encode(values.password).length>72){showMessage('La contraseña excede 72 bytes UTF-8.',true);return;}
    if(values.rol==='ADMINISTRADOR'&&!window.confirm('Esta cuenta podrá crear y administrar otros usuarios. ¿Continuar?'))return;
    const button=form.querySelector('button[type="submit"]'); button.disabled=true;
    try {
      const {confirm_password,...data}=values;
      await api.post('/api/admin/users',data);
      form.reset(); $('show-passwords').dispatchEvent(new Event('change'));
      showMessage('Cuenta creada correctamente.'); await loadUsers();
    } catch(error){showMessage(error.message,true);}
    finally{button.disabled=false;}
  });
  $('show-passwords').addEventListener('change',e=>{for(const name of ['password','confirm_password'])form.elements[name].type=e.target.checked?'text':'password';});
  $('search-users').addEventListener('input',renderUsers);
  $('refresh-users').addEventListener('click',loadUsers);
  $('logout-button').addEventListener('click',()=>api.logout());
  $('refresh-events').addEventListener('click',loadEvents);
  $('prev-page').addEventListener('click',()=>{if(page>1){page--;loadEvents();}});
  $('next-page').addEventListener('click',()=>{if(page<totalPages){page++;loadEvents();}});
  search.addEventListener('input',()=>{clearTimeout(searchTimer);++requestId;searchTimer=setTimeout(updateFilter,300);});
  filters.slice(1).forEach(f=>f.addEventListener('change',updateFilter));
  $('clear-filters').addEventListener('click',()=>{filters.forEach(f=>f.value=f===limit?'20':'');updateFilter();});
  for(const button of document.querySelectorAll('[data-status]'))button.addEventListener('click',()=>{status.value=button.dataset.status;updateFilter();});
  for(const button of document.querySelectorAll('[data-panel]'))button.addEventListener('click',()=>selectPanel(button.dataset.panel));
  loadProfile().then(ok=>{if(ok){loadCategories();loadEvents();}});
})();
