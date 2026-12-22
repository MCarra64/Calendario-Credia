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
    let iso = dateParam && /^\\d{4}-\\d{2}-\\d{2}$/.test(dateParam) ? dateParam : '';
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
      const event = result.data;
      document.title = 'CREDIA — ' + event.titulo;
      document.getElementById('event-title').textContent = event.titulo;
      const eventDate = getEventDate(event);
      document.getElementById('event-category').textContent = event.categoria || event.etiqueta || 'Actividad';
      if (eventDate) {
        document.getElementById('event-cover-day').textContent = String(eventDate.getDate());
        document.getElementById('event-cover-month').textContent = eventDate.toLocaleDateString('es-HN', { month: 'long' }).toUpperCase();
        document.getElementById('event-cover-year').textContent = String(eventDate.getFullYear());
        document.getElementById('event-weekday').textContent = eventDate.toLocaleDateString('es-HN', { weekday: 'long' });
      } else {
        document.getElementById('event-cover-day').textContent = '—';
        document.getElementById('event-cover-month').textContent = 'POR CONFIRMAR';
        document.getElementById('event-cover-year').textContent = '';
      }

      const cover = document.getElementById('event-cover');
      const style = 'fullbleed';
      const theme = ['ink', 'azul', 'celeste', 'verde', 'verde-oliva', 'gris', 'blanco', 'azul-acciones'].includes(event.tema_portada) ? event.tema_portada : 'ink';
      cover.classList.add('cover-style-' + style, 'cover-theme-' + theme);
      const palette = { ink:'#151C25', azul:'#2B88D9', celeste:'#80D2F2', verde:'#A2BF39', 'verde-oliva':'#A2A63C', gris:'#F2F2F2', blanco:'#FFFFFF', 'azul-acciones':'#0061A4' };
      cover.style.backgroundColor = palette[theme] || palette.ink;
      cover.querySelector('.event-cover-copy').style.backgroundColor = palette[theme] || palette.ink;
      cover.querySelector('.editorial-photo-stage').style.backgroundColor = palette[theme] || palette.ink;
      cover.style.setProperty('--cover-fade-color', palette[theme] || palette.ink);
      if (event.portada_url) {
        const image = document.getElementById('event-image');
        image.src = event.portada_url;
        image.alt = event.portada_alt || event.titulo;
        image.hidden = false;
      } else cover.classList.add('cover-without-image');

      const description = document.getElementById('event-description');
      if (event.descripcion) {
        description.textContent = event.descripcion;
        description.hidden = false;
      }
      const location = document.getElementById('event-location');
      if (event.ubicacion) {
        location.textContent = 'Lugar: ' + event.ubicacion;
        location.hidden = false;
      }

      const cards = document.getElementById('event-cards');
      cards.replaceChildren();
      (event.tarjetas || []).filter((card) => card.activo).sort((a, b) => a.orden - b.orden).forEach((card) => cards.appendChild(renderCard(card)));
      document.getElementById('no-event-cards').hidden = (event.tarjetas || []).some((card) => card.activo);
      loading.hidden = true;
      content.hidden = false;
    } catch (err) {
      loading.hidden = true;
      errorBox.hidden = false;
      errorBox.textContent = err.message;
    }
  }
  load();
})();
