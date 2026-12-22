(function () {
  const api = window.CrediaAPI;
  const form = document.getElementById('event-form');
  if (!api || !form) return;
  const params = new URLSearchParams(window.location.search);
  let eventId = Number(params.get('id')) || null;
  let currentStatus = 'BORRADOR', saving = false, pendingUploads = 0, initialized = false;
  let coverMediaId = null, coverUrl = '', cards = [], cardSequence = 1;
  const message = document.getElementById('editor-message');
  const cardList = document.getElementById('cards-editor-list');
  const coverFile = document.getElementById('input-cover-file');
  const $ = (id) => document.getElementById(id);
  const frame = $('preview-event');
  let previewData = null;
  let selectedKey = '';
  function highlightEditor(key, reveal = false) {
    selectedKey = key;
    form.querySelectorAll('[data-edit-key]').forEach(node => {
      const selected = node.dataset.editKey === key;
      node.classList.toggle('credia-editor-selected', selected);
      if (selected && reveal) node.scrollIntoView({block:'nearest',behavior:'smooth'});
    });
  }
  function selectEditor(key, reveal = false) {
    highlightEditor(key, reveal);
    frame.contentWindow?.postMessage({type:'credia:editor-select',key,reveal},window.location.origin);
  }
  const selectionStyle = document.createElement('style');
  selectionStyle.textContent = '.credia-editor-selected{outline:3px solid #2B88D9!important;outline-offset:-3px!important;}';
  document.head.appendChild(selectionStyle);
  form.querySelector('.editor-cover-section').dataset.editKey = 'cover';
  ['input-title','input-label','input-category','input-description','input-location'].forEach(id => {
    const node = $(id).closest('label');
    if(node) node.dataset.editKey = id === 'input-category' ? 'input-label' : id;
  });
  ['single-date-fields','annual-date-fields'].forEach(id => $(id).dataset.editKey = 'date');
  const dateMode = form.querySelector('.editor-date-mode');
  if(dateMode) dateMode.dataset.editKey = 'date';
  function handleEditorSelection(event) {
    const node = event.target.closest('[data-edit-key]');
    if(node && selectedKey !== node.dataset.editKey) selectEditor(node.dataset.editKey,true);
  }
  form.addEventListener('click',handleEditorSelection);
  form.addEventListener('focusin',handleEditorSelection);
  window.addEventListener('message',event => {
    if(event.origin !== window.location.origin || event.source !== frame.contentWindow) return;
    if(event.data?.type === 'credia:preview-reorder'){
      const from=cards.findIndex(card=>'card:'+card.localId===event.data.from);
      const to=cards.findIndex(card=>'card:'+card.localId===event.data.to);
      swapCards(from,to,true);
      return;
    }
    if(event.data?.type !== 'credia:preview-select')return;
    const key = event.data.key;
    if(!form.querySelectorAll('[data-edit-key]').length || !Array.from(form.querySelectorAll('[data-edit-key]')).some(node=>node.dataset.editKey===key)) return;
    if(document.body.classList.contains('editor-preview-mode')) setEditorMode('editor');
    highlightEditor(key,true);
  });
  function sendPreview() {
    if (previewData && frame.contentWindow) { frame.contentWindow.postMessage({ type: 'credia:preview-event', event: previewData }, window.location.origin); frame.contentWindow.postMessage({type:'credia:editor-select',key:selectedKey,reveal:false},window.location.origin); }
  }
  window.addEventListener('message', event => {
    if (event.origin === window.location.origin && event.source === frame.contentWindow && event.data?.type === 'credia:preview-ready') sendPreview();
  });
  frame.addEventListener('load', sendPreview);
  const make = (tag, className, text) => { const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined) element.textContent = text; return element; };
  const input = (value, type = 'text', placeholder = '') => { const node = document.createElement('input'); node.className = 'input-control'; node.type = type; node.value = value ?? ''; node.placeholder = placeholder; return node; };
  const textarea = (value, placeholder = '') => { const node = document.createElement('textarea'); node.className = 'input-control'; node.rows = 3; node.value = value ?? ''; node.placeholder = placeholder; return node; };
  const field = (labelText, control) => { const label = make('label', 'flex flex-col gap-2 text-xs font-semibold text-light-on-surface-variant', labelText); label.appendChild(control); return label; };
  const {colors:colorOptions,shapes:shapeOptions,sizes:sizeOptions,widgetSizes:widgetSizeOptions,widgetColors:widgetColorOptions,widgetStyles:widgetStyleOptions,motifs:motifOptions,createMotif,widgetMotif,heights:heightOptions,alignments:alignmentOptions,decorations:decorationOptions,icons:iconOptions,defaults:cardDefaults,createIcon} = window.CrediaEventCards;

  function showMessage(text, error = false) { message.textContent = text; message.className = 'notice mb-6 ' + (error ? 'notice-error' : 'notice-success'); message.hidden = false; }
  async function guard() { if (!api.getToken()) { window.location.href = 'login.html'; return false; } try { await api.me(); return true; } catch { api.clearToken(); window.location.href = 'login.html'; return false; } }
  async function upload(file, onSuccess, statusNode) { if (!file) return; pendingUploads++; updateActions(); statusNode.textContent = 'Subiendo imagen...'; try { const result = await api.uploadMedia(file); onSuccess(result.data); statusNode.textContent = 'Imagen cargada correctamente.'; renderPreview(); } catch (error) { statusNode.textContent = error.message; throw error; } finally { pendingUploads--; updateActions(); } }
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
      const result = { tipo: card.tipo, titulo: card.tipo==='DECORACION'?widgetMotif(card.motivo).label:card.titulo.trim(), contenido: card.tipo==='DECORACION'?null:card.contenido || null, valor_destacado: card.valor_destacado || null, media_id: card.media_id || null, texto_alternativo: card.texto_alternativo || null, texto_boton: card.texto_boton || null, orden: index + 1, forma: card.forma || 'rounded', tamano: card.tamano || 'full', alto: Number(card.alto || 1), alineacion: card.alineacion || 'auto', color: card.color || 'gris', etiqueta: card.etiqueta?.trim() || null, icono: card.icono || 'auto', decoracion: card.decoracion || 'organica', motivo: card.tipo==='DECORACION'?widgetMotif(card.motivo).value:null, giro: Number(card.giro ?? 0), escala: Number(card.escala ?? 100), estilo_widget: card.estilo_widget || 'duotono', activo: card.activo !== false };
      if (card.tipo === 'LISTA') result.items = (card.items || []).map((item, i) => ({ orden: i + 1, contenido: item.contenido }));
      return result;
    });
  }
  function addCard(type, data = {}) { cards.push({ localId: cardSequence++, tipo: type, titulo: data.titulo || ({ TEXTO: 'Información de la actividad', IMAGEN: 'Imagen de la actividad', CIFRA: 'Dato destacado', LISTA: 'Agenda de actividades', DETALLE: 'Información complementaria', ACCION: 'Actividad', DECORACION: 'Sol' }[type] || 'Tarjeta'), contenido: data.contenido || '', valor_destacado: data.valor_destacado || '', media_id: data.media_id || null, media_url: data.media_url || '', texto_alternativo: data.texto_alternativo || '', texto_boton: data.texto_boton || 'Ver actividad', items: (data.items || []).map(item => ({ contenido: item.contenido })), forma: data.forma || 'rounded', tamano: data.tamano || cardDefaults[type]?.tamano || 'full', alto: String(data.alto || 1), alineacion: data.alineacion || 'auto', color: data.color || cardDefaults[type]?.color || 'gris', etiqueta: data.etiqueta || '', icono: data.icono || 'auto', decoracion: data.decoracion || 'organica', motivo: data.motivo || 'sun', giro: String(data.giro ?? 0), escala: String(data.escala ?? 100), estilo_widget: data.estilo_widget || 'duotono', activo: data.activo !== false }); renderCards(); renderPreview(); }
  function swapCards(from,to,swapAlignment=false) {
    if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||!cards[from]||!cards[to])return;
    const key='card:'+cards[from].localId;
    if(swapAlignment)[cards[from].alineacion,cards[to].alineacion]=[cards[to].alineacion,cards[from].alineacion];
    [cards[from],cards[to]]=[cards[to],cards[from]];
    selectedKey=key;
    renderCards(); renderPreview(); selectEditor(key,true);
  }
  function renderCards() {
    cardList.replaceChildren(); $('card-count').textContent = cards.length + (cards.length === 1 ? ' elemento' : ' elementos');
    if (!cards.length) { cardList.appendChild(make('div', 'rounded-2xl border border-dashed border-light-outline-variant p-6 text-center text-sm text-light-on-surface-variant', 'Todavía no hay elementos. Agrega tarjetas o widgets decorativos.')); return; }
    cards.forEach((card, index) => {
      const panel = make('article', 'editor-card-config');
      const header = make('div', 'mb-4 flex items-center justify-between gap-3');
      const labels = { TEXTO: 'Texto', IMAGEN: 'Imagen', CIFRA: 'Cifra destacada', LISTA: 'Lista', DETALLE: 'Detalle', ACCION: 'Acción / actividad', DECORACION: 'Widget decorativo' };
      header.appendChild(make('span', 'rounded-full bg-white px-3 py-1 text-xs font-bold', (index+1) + ' · ' + (labels[card.tipo] || 'Tarjeta')));
      const controls = make('div', 'flex gap-2');
      const up = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold', '↑'); up.type = 'button'; up.disabled = index === 0; up.title = 'Mover antes'; up.setAttribute('aria-label','Mover tarjeta antes'); up.addEventListener('click', () => swapCards(index,index-1));
      const down = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold', '↓'); down.type = 'button'; down.disabled = index === cards.length - 1; down.title = 'Mover después'; down.setAttribute('aria-label','Mover tarjeta después'); down.addEventListener('click', () => swapCards(index,index+1));
      const remove = make('button', 'rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#8F2020]', 'Eliminar'); remove.type = 'button'; remove.addEventListener('click', () => { cards.splice(index, 1); renderCards(); renderPreview(); });
      controls.append(up, down, remove); header.appendChild(controls); panel.appendChild(header);
      panel.dataset.editKey = 'card:' + card.localId;
      const isWidget=card.tipo==='DECORACION';
      if(!isWidget){
      const labelInput = input(card.etiqueta, 'text', 'Ej. Cuencas vivas'); labelInput.maxLength = 80;
      labelInput.addEventListener('input', () => { card.etiqueta = labelInput.value; renderPreview(); });
      panel.appendChild(field('Etiqueta breve (opcional)', labelInput));
      const titleInput = input(card.titulo, 'text', 'Título de la tarjeta'); titleInput.maxLength = 180; titleInput.addEventListener('input', () => { card.titulo = titleInput.value; renderPreview(); }); panel.appendChild(field('Título', titleInput));
      const contentInput = textarea(card.contenido, 'Escribe aquí el contenido que quieres mostrar.'); contentInput.classList.add('mt-3'); contentInput.addEventListener('input', () => { card.contenido = contentInput.value; renderPreview(); }); panel.appendChild(field('Contenido', contentInput));
      if (card.tipo === 'CIFRA') { const valueInput = input(card.valor_destacado, 'text', 'Ej. 100+'); valueInput.addEventListener('input', () => { card.valor_destacado = valueInput.value; renderPreview(); }); const wrapper = field('Valor destacado', valueInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'LISTA') { const listInput = textarea((card.items || []).map(item => item.contenido).join('\n'), 'Escribe un elemento por línea.'); listInput.addEventListener('input', () => { card.items = listInput.value.split('\n').map(v => v.trim()).filter(Boolean).map(contenido => ({ contenido })); renderPreview(); }); const wrapper = field('Elementos de la lista (uno por línea)', listInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'ACCION') { const buttonInput = input(card.texto_boton, 'text', 'Texto del botón'); buttonInput.maxLength = 100; buttonInput.addEventListener('input', () => { card.texto_boton = buttonInput.value; renderPreview(); }); const wrapper = field('Texto del botón o llamada a la acción', buttonInput); wrapper.classList.add('mt-3'); panel.appendChild(wrapper); }
      if (card.tipo === 'IMAGEN') {
        const imageRow = make('div', 'mt-3 flex flex-col gap-3 sm:flex-row sm:items-center');
        const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp,image/avif'; file.setAttribute('aria-label', 'Seleccionar imagen para la tarjeta (máximo 15 MB)'); file.className = 'block min-w-0 flex-1 text-xs file:mr-2 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold';
        const status = make('p', 'text-xs text-light-on-surface-variant', card.media_id ? 'Imagen cargada.' : 'Selecciona una imagen para esta tarjeta.');
        file.addEventListener('change', async () => { const selected = file.files?.[0]; if (!selected) return; const previous = card.media_url; const local = URL.createObjectURL(selected); file.disabled = true; card.media_url = local; renderPreview(); try { await upload(selected, media => { card.media_id = media.media_id; card.media_url = media.url; }, status); } catch { card.media_url = previous; } finally { file.disabled = false; renderPreview(); URL.revokeObjectURL(local); } });
        imageRow.append(file, status); panel.appendChild(field('Fotografía', imageRow));
        const altInput = input(card.texto_alternativo, 'text', 'Descripción accesible de la imagen'); altInput.maxLength = 255; altInput.addEventListener('input', () => { card.texto_alternativo = altInput.value; renderPreview(); }); const altField = field('Texto alternativo', altInput); altField.classList.add('mt-3'); panel.appendChild(altField);
      }
      }
      const appearance = make('div', 'editor-card-appearance');
      const groups = isWidget ? [
        ['Motivo','motivo',motifOptions],
        ['Estilo de ilustración','estilo_widget',widgetStyleOptions],
        ['Ancho','tamano',widgetSizeOptions],
        ['Altura','alto',heightOptions],
        ['Posición horizontal','alineacion',alignmentOptions],
        ['Color','color',widgetColorOptions]
      ] : [
        ['Forma', 'forma', shapeOptions],
        ['Ancho','tamano',sizeOptions],
        ['Altura','alto',heightOptions],
        ['Posición horizontal','alineacion',alignmentOptions],
        ['Color de tarjeta','color',colorOptions],
        ['Decoración','decoracion',decorationOptions],
        ['Icono','icono',iconOptions]
      ];
      groups.forEach(([label,key,options])=>{
        const group=make('div','editor-card-option-group');
        group.appendChild(make('span','editor-card-option-label',label));
        const choices=make('div',key==='color'?'editor-card-swatches':key==='motivo'?'editor-card-pills editor-motif-options':'editor-card-pills');
        choices.dataset.presentationKey=key;
        choices.setAttribute('role','group'); choices.setAttribute('aria-label',label);
        options.forEach(option=>{
          const button=make('button',key==='color'?'editor-card-swatch':'editor-card-pill',key==='color'?undefined:option.label);
          button.type='button'; button.setAttribute('aria-label',option.label); button.title=option.label;
          button.dataset.optionValue=option.value;
          if(option.hex)button.style.setProperty('--card-swatch',option.hex);
          if(key==='motivo'){button.classList.add('editor-motif-option','widget-style-contorno');button.prepend(createMotif(option.value));}
          if(key==='forma'){const sample=make('span','editor-shape-sample card-shape-'+option.value);sample.setAttribute('aria-hidden','true');button.prepend(sample);}
          if(key==='icono'){const icon=createIcon(option.value);if(icon){icon.style.width='16px';icon.style.height='16px';icon.style.display='inline-block';icon.style.marginRight='5px';icon.style.verticalAlign='middle';button.prepend(icon);}}
          button.setAttribute('aria-pressed',String(card[key]===option.value));
          button.addEventListener('click',()=>{
            if(key==='motivo'){
              const before=widgetMotif(card.motivo);
              if(card.color===before.color)card.color=option.color;
              card.titulo=option.label;
            }
            card[key]=option.value;
            appearance.querySelectorAll('[data-presentation-key]').forEach(group=>group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(String(card[group.dataset.presentationKey])===b.dataset.optionValue))));
            renderPreview();
          });
          choices.appendChild(button);
        });
        group.appendChild(choices);
        if(key==='tamano'&&!isWidget) group.appendChild(make('small','editor-muted','Combina 7/12 con 5/12 o dos mitades.'));
        if(key==='alto')group.appendChild(make('small','editor-muted','Doble o triple ocupa dos o tres filas; otras tarjetas pueden ir a su lado.'));
        appearance.appendChild(group);
      });
      if(isWidget){
        for(const [label,key,min,max,step,suffix] of [['Giro','giro',-180,180,15,'°'],['Escala','escala',50,100,5,'%']]){
          const group=make('label','editor-card-option-group editor-widget-range');
          const header=make('span','editor-card-option-label',label);
          const value=make('span','editor-widget-range-value',String(card[key])+suffix);
          header.appendChild(value);
          const range=document.createElement('input');
          range.type='range';range.min=String(min);range.max=String(max);range.step=String(step);range.value=String(card[key]);
          range.setAttribute('aria-label',label);range.setAttribute('aria-valuetext',String(card[key])+suffix);
          range.addEventListener('input',()=>{card[key]=range.value;value.textContent=range.value+suffix;range.setAttribute('aria-valuetext',range.value+suffix);renderPreview();});
          group.append(header,range);appearance.appendChild(group);
        }
      }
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
    const category = $('input-category').selectedOptions[0]?.textContent || 'Actividad';
    const label = $('input-label').value.trim();
    let dates = [];
    try { dates = currentDates(); } catch { /* incomplete dates while editing */ }
    const first = dates[0];
    $('editor-mini-date').textContent = first ? (first.tipo_recurrencia === 'ANUAL' ? first.dia : Number(first.fecha_unica.slice(-2))) : '—';
    $('editor-mini-label').textContent = label || category;
    $('editor-mini-title').textContent = title;
    $('editor-cover-preview').style.backgroundColor = selectedCoverColor();
    highlightEditor(selectedKey);
    previewData = {
      titulo: title, categoria: category, etiqueta: label,
      descripcion: $('input-description').value.trim(), ubicacion: $('input-location').value.trim(),
      portada_url: coverUrl, portada_alt: $('input-cover-alt').value.trim(),
      tema_portada: $('input-theme').value, estilo_portada: 'fullbleed',
      fechas: dates, tarjetas: cards.map((card, index) => ({ ...card, orden: index + 1, activo: card.activo !== false }))
    };
    sendPreview();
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
    cards = (event.tarjetas || []).map(card => ({ localId: cardSequence++, tipo: card.tipo, titulo: card.titulo || '', contenido: card.contenido || '', valor_destacado: card.valor_destacado || '', media_id: card.media_id || null, media_url: card.media_url || '', texto_alternativo: card.texto_alternativo || '', texto_boton: card.texto_boton || 'Ver actividad', items: (card.items || []).map(item => ({ contenido: item.contenido })), forma: card.forma || 'rounded', tamano: card.tamano || 'full', alto: String(card.alto || 1), alineacion: card.alineacion || 'auto', color: card.color || 'gris', etiqueta: card.etiqueta || '', icono: card.icono || 'auto', decoracion: card.decoracion || 'organica', motivo: card.motivo || 'sun', giro: String(card.giro ?? 0), escala: String(card.escala ?? 100), estilo_widget: card.estilo_widget || 'duotono', activo: card.activo !== false }));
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
  function updateActions() {
    $('save-changes').hidden = !eventId;
    $('publish-event').hidden = !!eventId && currentStatus === 'PUBLICADO';
    ['save-draft', 'save-changes', 'publish-event'].forEach(id => { $(id).disabled = saving || pendingUploads > 0 || !initialized; });
  }
  async function performSave(action) {
    if (saving || pendingUploads || !initialized) return;
    if (action === 'draft' && currentStatus === 'PUBLICADO' && !window.confirm('Guardar como borrador retirará este evento del calendario público. ¿Continuar?')) return;
    const button = $(action === 'draft' ? 'save-draft' : action === 'publish' ? 'publish-event' : 'save-changes');
    const label = button.textContent;
    saving = true; updateActions(); button.textContent = 'Guardando...';
    try {
      await saveEvent();
      const status = action === 'draft' ? 'BORRADOR' : action === 'publish' ? 'PUBLICADO' : currentStatus;
      if (status !== currentStatus) {
        const result = await api.patch('/api/admin/events/' + eventId + '/publication', { estado_codigo: status });
        currentStatus = status; $('event-status').textContent = result.data.estado || status;
      }
      showMessage(action === 'publish' ? 'El evento fue publicado.' : action === 'draft' ? 'Borrador guardado correctamente.' : 'Cambios guardados correctamente.');
    } catch (error) { showMessage(error.message, true); }
    finally { saving = false; button.textContent = label; updateActions(); }
  }

  document.querySelectorAll('input[name="date-mode"]').forEach(radio => radio.addEventListener('change', () => { toggleDateMode(); renderPreview(); }));
  ['input-date', 'input-month', 'input-day', 'input-title', 'input-label', 'input-description', 'input-location', 'input-cover-alt', 'input-year-start', 'input-year-end'].forEach(id => $(id).addEventListener('input', renderPreview));
  $('input-category').addEventListener('change', renderPreview);
  document.querySelectorAll('[data-add-card]').forEach(button => button.addEventListener('click', () => {
    addCard(button.dataset.addCard);
    selectEditor('card:' + cards[cards.length - 1].localId, true);
  }));
  document.querySelectorAll('[data-cover-color]').forEach(button => button.addEventListener('click', () => setCoverTheme(button.dataset.coverColor)));
  function setEditorMode(mode) {
    const preview = mode !== 'editor';
    document.body.classList.toggle('editor-preview-mode', preview);
    document.body.classList.toggle('editor-desktop-preview', mode === 'desktop');
    document.body.classList.toggle('editor-mobile-preview', mode === 'mobile');
    $('tab-configurar').classList.toggle('is-active', !preview);
    $('tab-preview').classList.toggle('is-active', mode === 'desktop');
    $('tab-configurar').setAttribute('aria-selected', String(!preview));
    $('tab-preview').setAttribute('aria-selected', String(mode === 'desktop'));
    $('tab-mobile-preview').classList.toggle('is-active', mode === 'mobile');
    $('tab-mobile-preview').setAttribute('aria-selected', String(mode === 'mobile'));
    frame.title = mode === 'desktop' ? 'Vista de escritorio del evento' : 'Vista móvil del evento';
    renderPreview();
  }
  $('tab-configurar').addEventListener('click', () => setEditorMode('editor'));
  $('tab-preview').addEventListener('click', () => setEditorMode('desktop'));
  $('tab-mobile-preview').addEventListener('click', () => setEditorMode('mobile'));
  // When returning to a wide viewport, restore the two-column editing view.
  const narrowViewport = window.matchMedia('(max-width: 767px)');
  narrowViewport.addEventListener('change', event => {
    if (!event.matches && document.body.classList.contains('editor-mobile-preview')) setEditorMode('editor');
  });
  $('save-draft').addEventListener('click', () => performSave('draft'));
  $('save-changes').addEventListener('click', () => performSave('changes'));
  $('publish-event').addEventListener('click', () => performSave('publish'));
  $('logout-button').addEventListener('click', () => api.logout());
  updateActions();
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
    coverUrl = localUrl;
    pendingUploads++; coverFile.disabled = true; updateActions(); renderPreview();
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
      pendingUploads--; coverFile.disabled = false; updateActions(); renderPreview();
      URL.revokeObjectURL(localUrl);
    }
  });

  async function init() {
    if (!(await guard())) return;
    try { setDateDefaults(); await loadCatalogs(); if (eventId) { const result = await api.get('/api/admin/events/' + eventId); hydrateEvent(result.data); } else { renderCards(); renderPreview(); } toggleDateMode(); renderPreview(); initialized = true; updateActions(); }
    catch (error) { showMessage(error.message, true); }
  }
  init();
})();
