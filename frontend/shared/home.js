(function () {
  const api = window.CrediaAPI;
  if (!api) return;

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
  const localDate = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dateKey = (date) => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  const parseDate = (value) => {
    const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(year, month - 1, day);
  };
  const formatDate = (date, options) => date.toLocaleDateString('es-HN', options);

  function setText(id, value) {
    const element = $(id);
    if (element && value !== undefined && value !== null) element.textContent = value;
  }

  function setFeaturedEvent(event) {
    const date = parseDate(event.fecha_calendario);
    const isToday = dateKey(date) === dateKey(localDate(new Date()));
    setText('header-fecha-corta', formatDate(date, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase());
    setText('hero-dia-gigante', String(date.getDate()));
    setText('hero-anio', String(date.getFullYear()));
    setText('hero-mes', formatDate(date, { month: 'long' }));
    setText('hero-fecha-completa', formatDate(date, { day: '2-digit', month: '2-digit', year: 'numeric' }));
    setText('hero-dia-semana', formatDate(date, { weekday: 'long' }));
    setText('hero-etiqueta-tema', isToday ? 'Actividad de hoy' : 'Próxima fecha del calendario');
    setText('hero-titulo', event.titulo);
    setText('hero-introduccion', event.descripcion || event.etiqueta || 'Conoce esta fecha y descubre las actividades que CREDIA ha preparado.');
    
    const image = $('hero-imagen');
    if (image && event.portada_url) {
      image.src = event.portada_url;
      image.alt = event.portada_alt || event.titulo;
    }

    const cta = $('hero-cta');
    if (cta) {
      cta.href = 'detalle-actividad.html?' + new URLSearchParams({
        slug: event.slug,
        date: event.fecha_calendario,
        from: event.fecha_calendario.slice(0, 7)
      });
      cta.setAttribute('aria-label', 'Descubrir más sobre ' + event.titulo);
      cta.classList.remove('opacity-50', 'pointer-events-none');
      cta.removeAttribute('aria-disabled');
    }
  }

  function setEmptyState() {
    const today = localDate(new Date());
    setText('header-fecha-corta', formatDate(today, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase());
    setText('hero-dia-gigante', String(today.getDate()));
    setText('hero-anio', String(today.getFullYear()));
    setText('hero-mes', formatDate(today, { month: 'long' }));
    setText('hero-fecha-completa', formatDate(today, { day: '2-digit', month: '2-digit', year: 'numeric' }));
    setText('hero-dia-semana', formatDate(today, { weekday: 'long' }));
    setText('hero-etiqueta-tema', 'Calendario ambiental');
    setText('hero-titulo', 'Próximamente en CREDIA');
    setText('hero-introduccion', 'Estamos preparando nuevas fechas y actividades. Explora el calendario para conocer las próximas publicaciones.');
    const cta = $('hero-cta');
    if (cta) {
      cta.href = 'calendario.html';
      cta.setAttribute('aria-label', 'Descubre más fechas y actividades de CREDIA');
    }
  }

  async function loadFeaturedEvent() {
    const today = localDate(new Date());
    const todayKey = dateKey(today);
    const events = [];

    try {
      // Consulta el mes actual y continúa mes a mes hasta encontrar fechas futuras.
      for (let offset = 0; offset < 12; offset += 1) {
        const monthDate = new Date(today.getFullYear(), today.getMonth() + offset, 1);
        const month = monthDate.getFullYear() + '-' + pad(monthDate.getMonth() + 1);
        const result = await api.get('/api/public/calendar?month=' + month, { auth: false });
        const monthEvents = Array.isArray(result.data) ? result.data : [];
        events.push(...monthEvents.filter((event) => event.fecha_calendario >= todayKey));
        if (events.length) break;
      }

      events.sort((a, b) => a.fecha_calendario.localeCompare(b.fecha_calendario));
      if (events.length) setFeaturedEvent(events[0]);
      else setEmptyState();
    } catch (error) {
      console.error('No se pudo cargar la fecha destacada de CREDIA:', error);
      setEmptyState();
    }
  }

  loadFeaturedEvent();
})();
