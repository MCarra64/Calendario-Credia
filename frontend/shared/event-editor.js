(function () {
  const api = window.CrediaAPI;
  const form = document.getElementById('event-form');
  if (!api || !form) return;
  const params = new URLSearchParams(window.location.search);
  let eventId = Number(params.get('id')) || null;
  let currentStatus = 'BORRADOR';
  let coverMediaId = null, coverUrl = '', cards = [], cardSequence = 1;
  const message = document.getElementById('editor-message');
  const cardList = document.getElementById('cards-editor-list');
  const coverFile = document.getElementById('input-cover-file');
  const $ = (id) => document.getElementById(id);
  const make = (tag, className, text) => { const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined) element.textContent = text; return element; };
  const input = (value, type = 'text', placeholder = '') => { const node = document.createElement('input'); node.className = 'input-control'; node.type = type; node.value = value ?? ''; node.placeholder = placeholder; return node; };
  const textarea = (value, placeholder = '') => { const node = document.createElement('textarea'); node.className = 'input-control'; node.rows = 3; node.value = value ?? ''; node.placeholder = placeholder; return node; };
  const field = (labelText, control) => { const label = make('label', 'flex flex-col gap-2 text-xs font-semibold text-light-on-surface-variant', labelText); label.appendChild(control); return label; };
  const colorOptions = ['ink', 'azul', 'celeste-soft', 'celeste', 'verde', 'verde-soft', 'gris'];
  const shapeOptions = ['rounded', 'capsule', 'oval', 'editorial'];
  const sizeOptions = [{ value: 'full', label: 'Completa' }, { value: '7', label: '7/12' }, { value: '6', label: 'Mitad' }, { value: '5', label: '5/12' }];

  function showMessage(text, error = false) { message.textContent = text; message.className = 'notice mb-6 ' + (error ? 'notice-error' : 'notice-success'); message.hidden = false; message.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  async function guard() { if (!api.getToken()) { window.location.href = 'login.html'; return false; } try { await api.me(); return true; } catch { api.clearToken(); window.location.href = 'login.html'; return false; } }
  async function upload(file, onSuccess, statusNode) { if (!file) return; statusNode.textContent = 'Subiendo imagen...'; try { const result = await api.uploadMedia(file); onSuccess(result.data); statusNode.textContent = 'Imagen cargada correctamente.'; renderPreview(); } catch (error) { statusNode.textContent = error.message; throw error; } }
  function getDateMode() { return document.querySelector('input[name="date-mode"]:checked')?.value || 'UNICA'; }
  function toggleDateMode() { const annual = getDateMode() === 'ANUAL'; $('single-date-fields').hidden = annual; $('annual-date-fields').hidden = !annual; }
  function setDateDefaults() { const d = new Date(); const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); $('input-date').value = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') || '') ? params.get('fecha') : iso; }
  function currentDates() {
    if (getDateMode() === 'UNICA') { if (!$('input-date').value) throw new Error('Selecciona la fecha del evento.'); return [{ tipo_recurrencia: 'UNICA', fecha_unica: $('input-date').value }]; }
    const month = Number($('input-month').value), day = Number($('input-day').value);
    if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('El día de la recurrencia debe estar entre 1 y 31.');
    const result = { tipo_recurrencia: 'ANUAL', mes: month, dia: day };
    if ($('input-year-start').value) result.anio_inicio = Number($('input-year-start').value);
    if ($('input-year-end').value) result.anio_fin = Number($('input-year-end').value);
    return [result];
  }
  function cardPayload() {
    return cards.map((card, index) => {
      const result = { tipo: card.tipo, titulo: card.titulo.trim(), contenido: card.contenido || null, valor_destacado: card.valor_destacado || null, media_id: card.media_id || null, texto_alternativo: card.texto_alternativo || null, texto_boton: card.texto_boton || null, orden: index + 1, forma: card.forma || 'rounded', tamano: card.tamano || 'full', color: card.color || 'gris', activo: card.activo !== false };
      if (card.tipo === 'LISTA') result.items = (card.items || []).map((item, i) => ({ orden: i + 1, contenido: item.contenido }));
      return result;
    });
  }
  function addCard(type, data = {}) { cards.push({ localId: cardSequence++, tipo: type, titulo: data.titulo || ({ TEXTO: 'Información de la actividad', IMAGEN: 'Imagen de la actividad', CIFRA: 'Dato destacado', LISTA: 'Agenda de actividades', DETALLE: 'Información complementaria', ACCION: 'Actividad' }[type] || 'Tarjeta'), contenido: data.contenido || '', valor_destacado: data.valor_destacado || '', media_id: data.media_id || null, media_url: data.media_url || '', texto_alternativo: data.texto_alternativo || '', texto_boton: data.texto_boton || 'Ver actividad', items: (data.items || []).map(item => ({ contenido: item.contenido })), forma: data.forma || 'rounded', tamano: data.tamano || 'full', color: data.color || 'gris', activo: data.activo !== false }); renderCards(); renderPreview(); }
  function renderCards() {
    cardList.replaceChildren(); $('card-count').textContent = cards.length + (cards.length === 1 ? ' tarjeta' : ' tarjetas'); if ($('header-cards-count')) $('header-cards-count').textContent = $('card-count').textContent;
    if (!cards.length) { cardList.appendChild(make('div', 'rounded-2xl border border-dashed border-light-outline-variant p-6 text-center text-sm text-light-on-surface-variant', 'Todavía no hay tarjetas. Agrega las que necesites para esta fecha.')); return; }
    cards.forEach((card, index) => {
      const panel = make('article', 'rounded-2xl border border-light-outline-variant/70 bg-gris-claro p-4');
      const header = make('div', 'mb-4 flex items-center justify-between gap-3');
      const labels = { TEXTO: 'Texto', IMAGEN: 'Imagen', CIFRA: 'Cifra destacada', LISTA: 'Lista', DETALLE: 'Detalle', ACCION: 'Acción / actividad' };
      header.appendChild(make('span', 'rounded-full bg-white px-3 py-1 text-xs font-bold', labels[card.tipo] || 'Tarjeta'));
      const controls = make('div', 'flex gap-2');
      const up = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold', '↑'); up.type = 'button'; up.disabled = index === 0; up.addEventListener('click', () => { [cards[index - 1], cards[index]] = [cards[index], cards[index - 1]]; renderCards(); renderPreview(); });
      const down = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold', '↓'); down.type = 'button'; down.disabled = index === cards.length - 1; down.addEventListener('click', () => { [cards[index + 1], cards[index]] = [cards[index], cards[index + 1]]; renderCards(); renderPreview(); });
      const remove = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#8F2020]', 'Eliminar'); remove.type = 'button'; remove.addEventListener('click', () => { cards.splice(index, 1); renderCards(); renderPreview(); });
      controls.append(up, down, remove); header.appendChild(controls); panel.appendChild(header);
      const titleInput = input(card.titulo, 'text', 'Título de la tarjeta'); titleInput.maxLength = 180; titleInput.addEventListener('input', () => { card.titulo = titleInput.value; renderPreview(); }); panel.appendChild(field('Título', titleInput));
      const contentInput = textarea(card.contenido, 'Escribe aquí el contenido que quieres mostrar.'); contentInput.classList.add('mt-3'); contentInput.addEventListener('input', () => { card.contenido = contentInput.value; renderPreview(); }); panel.appendChild(field('Contenido', contentInput));
      if (card.tipo === 'CIFRA') { const valueInput = input(card.valor_destacado, 'text', 'Ej. 100+'); valueInput.addEventListener('input', () => { card.valor_destacado = valueInput.value; renderPreview(); }); const wrapper = field('Valor destacado', valueInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'LISTA') { const listInput = textarea((card.items || []).map(item => item.contenido).join('\n'), 'Escribe un elemento por línea.'); listInput.addEventListener('input', () => { card.items = listInput.value.split('\n').map(v => v.trim()).filter(Boolean).map(contenido => ({ contenido })); renderPreview(); }); const wrapper = field('Elementos de la lista (uno por línea)', listInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'ACCION') { const buttonInput = input(card.texto_boton, 'text', 'Texto del botón'); buttonInput.maxLength = 100; buttonInput.addEventListener('input', () => { card.texto_boton = buttonInput.value; renderPreview(); }); const wrapper = field('Texto del botón o llamada a la acción', buttonInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'IMAGEN') {
        const imageRow = make('div', 'mt-3 flex flex-col gap-3 sm:flex-row sm:items-center');
        const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp,image/avif'; file.setAttribute('aria-label', 'Seleccionar imagen para la tarjeta (máximo 15 MB)'); file.className = 'block min-w-0 flex-1 text-xs file:mr-2 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold';
        const status = make('p', 'text-xs text-light-on-surface-variant', card.media_id ? 'Imagen cargada.' : 'Selecciona una imagen para esta tarjeta.');
        file.addEventListener('change', async () => { const selected = file.files?.[0]; if (!selected) return; try { await upload(selected, media => { card.media_id = media.media_id; card.media_url = media.url; }, status); } catch { } });
        imageRow.append(file, status); panel.appendChild(field('Fotografía', imageRow));
        if (card.media_url) { const img = make('img', 'mt-3 max-h-44 w-auto rounded-xl object-cover'); img.src = card.media_url; img.alt = card.texto_alternativo || card.titulo; panel.appendChild(img); }
        const altInput = input(card.texto_alternativo, 'text', 'Descripción accesible de la imagen'); altInput.maxLength = 255; altInput.addEventListener('input', () => { card.texto_alternativo = altInput.value; }); const altField = field('Texto alternativo', altInput); altField.classList.add('mt-3'); panel.appendChild(altField);
      }
      const appearance = make('div', 'mt-4 grid gap-3 sm:grid-cols-3');
      const shape = document.createElement('select'); shape.className = 'input-control text-xs'; shapeOptions.forEach(option => { const opt = make('option', '', option); opt.value = option; opt.selected = card.forma === option; shape.appendChild(opt); }); shape.addEventListener('change', () => { card.forma = shape.value; renderPreview(); }); appearance.appendChild(field('Forma', shape));
      const size = document.createElement('select'); size.className = 'input-control text-xs'; sizeOptions.forEach(option => { const opt = make('option', '', option.label); opt.value = option.value; opt.selected = card.tamano === option.value; size.appendChild(opt); }); size.addEventListener('change', () => { card.tamano = size.value; renderPreview(); }); appearance.appendChild(field('Tamaño', size));
      const color = document.createElement('select'); color.className = 'input-control text-xs'; colorOptions.forEach(option => { const opt = make('option', '', option); opt.value = option; opt.selected = card.color === option; color.appendChild(opt); }); color.addEventListener('change', () => { card.color = color.value; renderPreview(); }); appearance.appendChild(field('Color', color));
      panel.appendChild(appearance); cardList.appendChild(panel);
    });
  }
  const coverPalette = { ink:'#151C25', azul:'#2B88D9', celeste:'#80D2F2', verde:'#A2BF39', 'verde-oliva':'#A2A63C', gris:'#F2F2F2', blanco:'#FFFFFF', 'azul-acciones':'#0061A4' };
  function selectedCoverColor() { return coverPalette[$('input-theme').value] || coverPalette.ink; }
  function setCoverTheme(theme) {
    const value = coverPalette[theme] ? theme : 'ink';
    $('input-theme').value = value;
    document.querySelectorAll('[data-cover-color]').forEach(button => {
      const selected = button.dataset.coverColor === value;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    renderPreview();
  }
  function renderPreview() {
    const title = $('input-title').value.trim() || 'Título del evento';
    const label = $('input-label').value.trim() || $('input-category').selectedOptions[0]?.textContent || 'Actividad';
    const description = $('input-description').value.trim();
    const location = $('input-location').value.trim();
    let date = null, dateText = 'Fecha por confirmar';
    if (getDateMode() === 'ANUAL') {
      const day = Number($('input-day').value) || 1, month = Number($('input-month').value) || 1;
      date = new Date(2024, month - 1, day);
      dateText = date.toLocaleDateString('es-HN', {day:'2-digit',month:'long'});
    } else if ($('input-date').value) {
      const parts = $('input-date').value.split('-').map(Number);
      date = new Date(parts[0], parts[1]-1, parts[2]);
      dateText = date.toLocaleDateString('es-HN', {day:'2-digit',month:'long',year:'numeric'});
    }
    const day = date ? String(date.getDate()) : '—';
    const month = date ? date.toLocaleDateString('es-HN',{month:'long'}).toUpperCase() : 'POR CONFIRMAR';
    const year = date && getDateMode() !== 'ANUAL' ? String(date.getFullYear()) : '';
    $('preview-event-day').textContent = day;
    $('preview-event-month').textContent = month;
    $('preview-event-year').textContent = year;
    $('preview-event-date').textContent = dateText;
    $('preview-event-weekday').textContent = date ? date.toLocaleDateString('es-HN',{weekday:'long'}) : '';
    $('preview-event-title').textContent = title;
    $('preview-event-category').textContent = label;
    $('preview-event-description').textContent = description;
    $('preview-event-description').hidden = !description;
    $('preview-event-location').textContent = location ? 'Lugar: ' + location : '';
    $('preview-event-location').hidden = !location;
    const color = selectedCoverColor();
    const cover = $('preview-event-cover');
    cover.className = 'detail-preview-cover cover-style-fullbleed cover-theme-' + $('input-theme').value;
    cover.style.backgroundColor = color;
    const stage = cover.querySelector('.editorial-photo-stage');
    stage.style.backgroundColor = color;
    cover.querySelector('.event-cover-copy').style.backgroundColor = color;
    stage.querySelector('.detail-hero').style.background = 'linear-gradient(180deg,rgba(10,18,16,.18),rgba(10,18,16,.04) 48%,rgba(10,18,16,.68)),linear-gradient(135deg,' + color + '99,' + color + '22)';
    const image = $('preview-event-image');
    if (coverUrl) { image.src = coverUrl; image.alt = $('input-cover-alt').value.trim() || title; image.hidden = false; }
    else { image.removeAttribute('src'); image.hidden = true; }
    const preview = $('preview-cards');
    preview.replaceChildren();
    const activeCards = cards.filter(card => card.activo !== false);
    activeCards.forEach((card, index) => {
      const article = make('article', 'card-color-' + (colorOptions.includes(card.color) ? card.color : 'gris') + ' card-shape-' + (shapeOptions.includes(card.forma) ? card.forma : 'rounded') + ' event-info-card overflow-hidden p-5');
      if (card.tipo === 'IMAGEN' && card.media_url) {
        const img = make('img','mb-4 max-h-72 w-full rounded-xl object-cover');
        img.src = card.media_url; img.alt = card.texto_alternativo || card.titulo || 'Imagen de la actividad'; img.loading='lazy'; article.appendChild(img);
      }
      if (card.tipo === 'CIFRA' && card.valor_destacado) article.appendChild(make('p','mb-2 text-4xl font-extrabold leading-none',card.valor_destacado));
      article.appendChild(make('h3','text-lg font-bold leading-snug',card.titulo || ''));
      if (card.contenido) article.appendChild(make('p','mt-2 whitespace-pre-line text-sm leading-6 opacity-90',card.contenido));
      if (card.tipo === 'LISTA' && card.items?.length) {
        const list=make('ol','mt-4 flex flex-col gap-3');
        card.items.forEach((item,i)=>{const li=make('li','flex items-start gap-3 text-sm leading-6');li.appendChild(make('span','flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/70 text-xs font-bold text-ink',String(i+1)));li.appendChild(make('span','pt-0.5',item.contenido));list.appendChild(li);});
        article.appendChild(list);
      }
      if (card.tipo === 'ACCION' && card.texto_boton) article.appendChild(make('span','mt-4 inline-flex rounded-full bg-white/85 px-4 py-2 text-xs font-bold text-ink',card.texto_boton));
      preview.appendChild(article);
    });
    $('preview-no-cards').hidden = activeCards.length > 0;
  }
  function hydrateEvent(event) {
    currentStatus = event.estado_codigo || 'BORRADOR'; $('editor-heading').textContent = 'Editar evento'; $('event-status').textContent = event.estado || currentStatus;
    $('input-title').value = event.titulo || ''; $('input-label').value = event.etiqueta || ''; $('input-description').value = event.descripcion || ''; $('input-location').value = event.ubicacion || '';
    $('input-category').value = String(event.categoria_id); $('input-theme').value = coverPalette[event.tema_portada] ? event.tema_portada : 'ink'; $('input-cover-alt').value = event.portada_alt || ''; setCoverTheme($('input-theme').value);
    coverMediaId = event.portada_media_id || null; coverUrl = event.portada_url || '';
    if (coverUrl) { $('cover-preview').src = coverUrl; $('cover-preview').hidden = false; $('cover-empty').hidden = true; $('cover-upload-status').textContent = 'Portada guardada. Selecciona otra para reemplazarla.'; }
    const date = (event.fechas || [])[0];
    if (date?.tipo_recurrencia === 'ANUAL') { document.querySelector('input[name="date-mode"][value="ANUAL"]').checked = true; $('input-month').value = String(date.mes); $('input-day').value = String(date.dia); $('input-year-start').value = date.anio_inicio || ''; $('input-year-end').value = date.anio_fin || ''; }
    else { document.querySelector('input[name="date-mode"][value="UNICA"]').checked = true; $('input-date').value = date?.fecha_unica || $('input-date').value; }
    cards = (event.tarjetas || []).map(card => ({ localId: cardSequence++, tipo: card.tipo, titulo: card.titulo || '', contenido: card.contenido || '', valor_destacado: card.valor_destacado || '', media_id: card.media_id || null, media_url: card.media_url || '', texto_alternativo: card.texto_alternativo || '', texto_boton: card.texto_boton || 'Ver actividad', items: (card.items || []).map(item => ({ contenido: item.contenido })), forma: card.forma || 'rounded', tamano: card.tamano || 'full', color: card.color || 'gris', activo: card.activo !== false }));
    toggleDateMode(); renderCards(); renderPreview();
  }
  async function loadCatalogs() {
    const result = await api.get('/api/admin/catalogs'); const select = $('input-category'); select.replaceChildren();
    (result.data.categorias || []).forEach(category => { const option = make('option', '', category.nombre); option.value = category.categoria_id; select.appendChild(option); });
    if (!select.options.length) throw new Error('No hay categorías disponibles en la base de datos.');
  }
  async function saveEvent() {
    const title = $('input-title').value.trim(), categoryId = Number($('input-category').value);
    if (!title) throw new Error('El título del evento es obligatorio.');
    if (!categoryId) throw new Error('Selecciona una categoría.');
    if (cards.some(card => card.tipo === 'IMAGEN' && !card.media_id)) throw new Error('Carga una imagen en cada tarjeta de tipo Imagen antes de guardar.');
    const payload = { categoria_id: categoryId, titulo: title, etiqueta: $('input-label').value.trim() || null, descripcion: $('input-description').value.trim() || null, ubicacion: $('input-location').value.trim() || null, portada_media_id: coverMediaId, portada_alt: $('input-cover-alt').value.trim() || null, tema_portada: $('input-theme').value, estilo_portada: 'fullbleed', fechas: currentDates(), tarjetas: cardPayload() };
    let result;
    if (eventId) result = await api.patch('/api/admin/events/' + eventId, payload);
    else { payload.estado_codigo = 'BORRADOR'; result = await api.post('/api/admin/events', payload); eventId = result.data.evento_id; history.replaceState(null, '', window.location.pathname + '?id=' + encodeURIComponent(eventId)); $('editor-heading').textContent = 'Editar evento'; }
    currentStatus = result.data.estado_codigo || currentStatus; $('event-status').textContent = result.data.estado || currentStatus; return result.data;
  }
  async function saveDraft() { const button = $('save-draft'); button.disabled = true; button.textContent = 'Guardando...'; try { await saveEvent(); showMessage('El evento se guardó correctamente.'); } catch (error) { showMessage(error.message, true); } finally { button.disabled = false; button.textContent = eventId ? 'Guardar cambios' : 'Guardar borrador'; } }
  async function publishEvent() { const button = $('publish-event'); button.disabled = true; button.textContent = 'Publicando...'; try { await saveEvent(); const result = await api.patch('/api/admin/events/' + eventId + '/publication', { estado_codigo: 'PUBLICADO' }); currentStatus = 'PUBLICADO'; $('event-status').textContent = result.data.estado || 'Publicado'; showMessage('El evento fue publicado y ya puede aparecer en el calendario público.'); } catch (error) { showMessage(error.message, true); } finally { button.disabled = false; button.textContent = 'Guardar y publicar'; } }
  function showMessage(text, error = false) { message.textContent = text; message.className = 'notice mb-6 ' + (error ? 'notice-error' : 'notice-success'); message.hidden = false; message.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }

  document.querySelectorAll('input[name="date-mode"]').forEach(radio => radio.addEventListener('change', () => { toggleDateMode(); renderPreview(); }));
  ['input-date', 'input-month', 'input-day', 'input-title', 'input-label', 'input-description', 'input-location', 'input-cover-alt'].forEach(id => $(id).addEventListener('input', renderPreview));
  $('input-category').addEventListener('change', renderPreview);
  document.querySelectorAll('[data-add-card]').forEach(button => button.addEventListener('click', () => addCard(button.dataset.addCard)));
  document.querySelectorAll('[data-cover-color]').forEach(button => button.addEventListener('click', () => setCoverTheme(button.dataset.coverColor)));
  function setEditorMode(mode) {
    const preview = mode === 'preview';
    document.body.classList.toggle('editor-preview-mode', preview);
    $('tab-configurar').classList.toggle('is-active', !preview);
    $('tab-preview').classList.toggle('is-active', preview);
    $('tab-configurar').setAttribute('aria-selected', String(!preview));
    $('tab-preview').setAttribute('aria-selected', String(preview));
    $('preview-toggle').textContent = preview ? 'Seguir editando' : 'Vista previa';
    if (preview) renderPreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('tab-configurar').addEventListener('click', () => setEditorMode('editor'));
  $('tab-preview').addEventListener('click', () => setEditorMode('preview'));
  $('preview-toggle').addEventListener('click', () => setEditorMode(document.body.classList.contains('editor-preview-mode') ? 'editor' : 'preview'));
  $('save-draft').addEventListener('click', saveDraft); $('publish-event').addEventListener('click', publishEvent); $('logout-button').addEventListener('click', () => api.logout());
  coverFile.addEventListener('change', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const file = coverFile.files?.[0];
    if (!file) return;
    const status = $('cover-upload-status');
    const preview = $('cover-preview');
    const empty = $('cover-empty');
    const previousUrl = coverUrl;
    const previousMediaId = coverMediaId;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      status.textContent = 'Formato no válido. Usa JPG, PNG, WEBP o AVIF.';
      coverFile.value = '';
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      status.textContent = 'La imagen supera el límite de 15 MB.';
      coverFile.value = '';
      return;
    }
    const localUrl = URL.createObjectURL(file);
    preview.src = localUrl;
    preview.hidden = false;
    empty.hidden = true;
    status.textContent = 'Preparando imagen y subiendo al servidor...';
    try {
      const result = await api.uploadMedia(file);
      if (!result?.data?.media_id || !result?.data?.url) throw new Error('El servidor no confirmó el registro de la imagen en la base de datos.');
      coverMediaId = result.data.media_id;
      coverUrl = result.data.url;
      preview.src = coverUrl;
      status.textContent = 'Imagen cargada correctamente.';
    } catch (error) {
      coverMediaId = previousMediaId;
      coverUrl = previousUrl;
      if (previousUrl) {
        preview.src = previousUrl;
        preview.hidden = false;
        empty.hidden = true;
      } else {
        preview.removeAttribute('src');
        preview.hidden = true;
        empty.hidden = false;
      }
      status.textContent = 'No se pudo subir la imagen: ' + error.message;
    } finally {
      URL.revokeObjectURL(localUrl);
    }
  });

  async function init() {
    if (!(await guard())) return;
    try { setDateDefaults(); await loadCatalogs(); if (eventId) { const result = await api.get('/api/admin/events/' + eventId); hydrateEvent(result.data); } else { renderCards(); renderPreview(); } toggleDateMode(); renderPreview(); $('save-draft').textContent = eventId ? 'Guardar cambios' : 'Guardar borrador'; }
    catch (error) { showMessage(error.message, true); }
  }
  init();
})();
