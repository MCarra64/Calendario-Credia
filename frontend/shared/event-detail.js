(function () {
  const api = window.CrediaAPI;
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  const dateParam = params.get('date');
  const loading = document.getElementById('event-loading');
  const errorBox = document.getElementById('event-error');
  const content = document.getElementById('event-content');
  const headerDate = document.getElementById('header-fecha-corta');
  if (headerDate) headerDate.textContent = new Date().toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function getEventDate(event) {
    let iso = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : '';
    if (!iso) {
      const date = (event.fechas || [])[0];
      if (!date) return null;
      iso = date.fecha_unica;
      if (date.tipo_recurrencia === 'ANUAL') {
        const now = new Date();
        iso = now.getFullYear() + '-' + String(date.mes).padStart(2, '0') + '-' + String(date.dia).padStart(2, '0');
      }
    }
    if (!iso) return null;
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function displayDate(event) {
    const date = getEventDate(event);
    return date ? date.toLocaleDateString('es-HN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Fecha por confirmar';
  }

  function wireReturnLinks() {
    const fallback = dateParam
      ? 'calendario.html?' + new URLSearchParams({ month: dateParam.slice(0, 7), date: dateParam }).toString()
      : 'calendario.html';
    document.querySelectorAll('[data-return-previous]').forEach((link) => {
      link.href = fallback;
      link.addEventListener('click', (event) => {
        if (window.history.length > 1) {
          event.preventDefault();
          window.history.back();
        }
      });
    });
  }

  function renderCard(card) {
    return window.CrediaEventCards.render(card);
  }

  // Both the public route and the editor iframe use the exact same renderer.
  const embedded = params.get('preview') === 'editor' && window.parent !== window;
  let selectedKey = '';
  function highlightPreview(key, reveal = false) {
    selectedKey = key;
    document.querySelectorAll('[data-edit-key]').forEach(node => {
      const selected = node.dataset.editKey === key;
      node.classList.toggle('credia-preview-selected', selected);
      if (selected && reveal) node.scrollIntoView({block:'nearest', behavior:'smooth'});
    });
  }
  function renderEvent(event) {
    document.title = 'CREDIA — ' + event.titulo;
    document.getElementById('event-title').textContent = event.titulo;
    const eventDate = getEventDate(event);
    document.getElementById('event-category').textContent = event.etiqueta || event.categoria || 'Actividad';
    document.getElementById('event-cover-day').textContent = eventDate ? String(eventDate.getDate()) : '—';
    document.getElementById('event-cover-month').textContent = eventDate ? eventDate.toLocaleDateString('es-HN', { month: 'long' }).toUpperCase() : 'POR CONFIRMAR';
    document.getElementById('event-cover-year').textContent = eventDate ? String(eventDate.getFullYear()) : '';
    document.getElementById('event-weekday').textContent = eventDate ? eventDate.toLocaleDateString('es-HN', { weekday: 'long' }) : '';
    const cover = document.getElementById('event-cover');
    const palette = { ink:'#151C25', azul:'#2B88D9', celeste:'#80D2F2', verde:'#A2BF39', 'verde-oliva':'#A2A63C', gris:'#F2F2F2', blanco:'#FFFFFF', 'azul-acciones':'#0061A4' };
    const theme = Object.prototype.hasOwnProperty.call(palette, event.tema_portada) ? event.tema_portada : 'ink';
    for (const name of [...cover.classList]) if (name.startsWith('cover-theme-')) cover.classList.remove(name);
    cover.classList.add('cover-style-fullbleed', 'cover-theme-' + theme);
    cover.classList.toggle('cover-without-image', !event.portada_url);
    cover.style.backgroundColor = palette[theme];
    cover.querySelector('.event-cover-copy').style.backgroundColor = palette[theme];
    cover.querySelector('.editorial-photo-stage').style.backgroundColor = palette[theme];
    cover.style.setProperty('--cover-fade-color', palette[theme]);
    const image = document.getElementById('event-image');
    if (event.portada_url) {
      if (image.getAttribute('src') !== event.portada_url) image.src = event.portada_url;
      image.alt = event.portada_alt || event.titulo;
      image.hidden = false;
    } else { image.removeAttribute('src'); image.hidden = true; }
    const description = document.getElementById('event-description');
    description.textContent = event.descripcion || '';
    description.hidden = !event.descripcion;
    const location = document.getElementById('event-location');
    location.textContent = event.ubicacion ? 'Lugar: ' + event.ubicacion : '';
    location.hidden = !event.ubicacion;
    const cards = document.getElementById('event-cards');
    const active = (event.tarjetas || []).filter(card => card.activo).sort((a,b) => a.orden - b.orden);
    const nodes = active.map(card => {
      const node = renderCard(card);
      if (embedded && card.localId != null) {
        node.dataset.editKey = 'card:' + card.localId;
        if(card.tipo==='DECORACION'){node.removeAttribute('aria-hidden');node.setAttribute('aria-label','Widget decorativo: '+window.CrediaEventCards.widgetMotif(card.motivo).label);}
        node.draggable = true;
        node.title = 'Arrastra sobre otro elemento para intercambiar su posición';
        node.querySelectorAll('img').forEach(image=>{image.draggable=false;});
      }
      return node;
    });
    cards.replaceChildren(...window.CrediaEventCards.arrange(active,nodes));
    if (embedded) highlightPreview(selectedKey);
    document.getElementById('no-event-cards').hidden = active.length > 0;
    loading.hidden = true;
    errorBox.hidden = true;
    content.hidden = false;
  }

  async function load() {
    if (!slug) {
      loading.hidden = true;
      errorBox.hidden = false;
      errorBox.textContent = 'No se indicó qué actividad mostrar.';
      return;
    }
    wireReturnLinks();
    try {
      const result = await api.get('/api/public/events/' + encodeURIComponent(slug), { auth: false });
      renderEvent(result.data);
    } catch (err) {
      loading.hidden = true;
      errorBox.hidden = false;
      errorBox.textContent = err.message;
    }
  }
  if (params.get('preview') === 'editor' && window.parent !== window) {
    // The iframe document, not an outer container or its body, owns vertical scrolling.
    const root = document.documentElement;
    root.style.setProperty('overflow-y', 'auto', 'important');
    root.style.setProperty('overflow-x', 'hidden', 'important');
    root.style.setProperty('scroll-behavior', 'auto', 'important');
    root.style.setProperty('overscroll-behavior-y', 'contain', 'important');
    document.body.style.setProperty('overflow', 'visible', 'important');
    document.body.style.setProperty('height', 'auto', 'important');
    // Normalize mouse-wheel deltas in embedded mode; preserve zoom and horizontal gestures.
    window.addEventListener('wheel', event => {
      if (event.defaultPrevented || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      const scroll = document.scrollingElement;
      if (!scroll || scroll.scrollHeight <= scroll.clientHeight) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroll.clientHeight : 1);
      if (event.cancelable) {
        event.preventDefault();
        scroll.scrollTop += delta;
      }
    }, { passive: false });
    const style = document.createElement('style');
    style.textContent = '[data-edit-key]{cursor:pointer} .credia-preview-selected{outline:3px solid #2B88D9!important;outline-offset:-3px!important;}';
    style.textContent += ' .event-info-card[draggable=true]{cursor:grab} .event-info-card.credia-dragging{opacity:.65;cursor:grabbing} .event-info-card.credia-drop-target{outline:3px dashed #2B88D9!important;outline-offset:-4px!important;}';
    document.head.appendChild(style);
    const cardGrid=document.getElementById('event-cards');
    let draggedKey='';
    function clearDrag(){
      draggedKey='';
      cardGrid.querySelectorAll('.credia-dragging,.credia-drop-target').forEach(node=>node.classList.remove('credia-dragging','credia-drop-target'));
    }
    cardGrid.addEventListener('dragstart',event=>{
      const node=event.target.closest('.event-info-card[draggable=true]');
      if(!node||!event.dataTransfer)return;
      draggedKey=node.dataset.editKey;
      event.dataTransfer.effectAllowed='move';
      event.dataTransfer.setData('text/plain',draggedKey);
      node.classList.add('credia-dragging');
    });
    cardGrid.addEventListener('dragover',event=>{
      const node=event.target.closest('.event-info-card[draggable=true]');
      if(!draggedKey||!node||node.dataset.editKey===draggedKey)return;
      event.preventDefault();
      event.dataTransfer.dropEffect='move';
      cardGrid.querySelectorAll('.credia-drop-target').forEach(target=>target.classList.toggle('credia-drop-target',target===node));
      node.classList.add('credia-drop-target');
    });
    cardGrid.addEventListener('dragleave',event=>{
      const node=event.target.closest('.event-info-card[draggable=true]');
      if(node&&!node.contains(event.relatedTarget))node.classList.remove('credia-drop-target');
    });
    cardGrid.addEventListener('drop',event=>{
      const node=event.target.closest('.event-info-card[draggable=true]');
      if(!draggedKey||!node)return;
      event.preventDefault();
      const from=draggedKey,to=node.dataset.editKey;
      clearDrag();
      if(from!==to)window.parent.postMessage({type:'credia:preview-reorder',from,to},window.location.origin);
    });
    cardGrid.addEventListener('dragend',clearDrag);
    const targets = {'event-cover':'cover','event-title':'input-title','event-category':'input-label','event-description':'input-description','event-location':'input-location','event-cover-day':'date','event-cover-month':'date','event-cover-year':'date','event-weekday':'date'};
    Object.entries(targets).forEach(([id,key]) => {const node=document.getElementById(id);if(node)node.dataset.editKey=key;});
    document.addEventListener('click', event => {
      const node=event.target.closest('[data-edit-key]');
      if (!node) return;
      event.preventDefault();
      highlightPreview(node.dataset.editKey);
      window.parent.postMessage({type:'credia:preview-select',key:node.dataset.editKey},window.location.origin);
    },true);
    // Only accept unsaved data from the embedding same-origin editor.
    document.querySelectorAll('[data-return-previous], .credia-header-brand').forEach(link => link.addEventListener('click', event => event.preventDefault()));
    window.addEventListener('message', message => {
      if (message.origin !== window.location.origin || message.source !== window.parent || !['credia:preview-event','credia:editor-select'].includes(message.data?.type)) return;
      if (message.data.type === 'credia:editor-select') { highlightPreview(message.data.key, message.data.reveal); return; }
      if (message.data.event && typeof message.data.event === 'object') renderEvent(message.data.event);
    });
    window.parent.postMessage({ type: 'credia:preview-ready' }, window.location.origin);
  } else load();
})();
