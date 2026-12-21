(function () {
  const api = window.CrediaAPI;
  if (!api) return;

  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  };
  const dateKey = (date) => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  const parseDate = (value) => {
    const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
    return new Date(year, month - 1, day);
  };
  const formatDate = (date, options) => date.toLocaleDateString('es-HN', options);
  const eventUrl = (event) => 'detalle-actividad.html?' + new URLSearchParams({
    slug: event.slug, date: event.fecha_calendario, from: event.fecha_calendario.slice(0, 7)
  });

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function setText(id, value) {
    const node = $(id);
    if (node && value !== undefined && value !== null) node.textContent = value;
  }

  function setCurrentHeaderDate() {
    const now = today();
    setText('header-fecha-corta', formatDate(now, { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase());
  }


  function animateFeaturedContent(){
    const hero=$('portada');
    if(!hero)return;
    hero.classList.remove('hero-content-ready');
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      hero.classList.add('hero-content-ready');return;
    }
    requestAnimationFrame(()=>hero.classList.add('hero-content-ready'));
  }
  function setFeaturedEvent(event) {
    const date = parseDate(event.fecha_calendario);
    const isToday = dateKey(date) === dateKey(today());
    setText('hero-dia-gigante', String(date.getDate()));
    setText('hero-anio', String(date.getFullYear()));
    setText('hero-mes', formatDate(date, { month: 'long' }));
    setText('hero-fecha-completa', formatDate(date, { day: '2-digit', month: '2-digit', year: 'numeric' }));
    setText('hero-dia-semana', formatDate(date, { weekday: 'long' }));
    setText('hero-etiqueta-tema', isToday ? 'Actividad de hoy' : 'Próxima fecha ambiental');
    setText('hero-titulo', event.titulo);
    setText('hero-introduccion', event.descripcion || event.etiqueta || 'Conoce esta fecha y descubre las actividades que CREDIA ha preparado.');

    const image = $('hero-imagen');
    if (image) {
      if (event.portada_url) {
        image.src = event.portada_url;
        image.alt = event.portada_alt || event.titulo;
        image.hidden = false;
      } else {
        image.removeAttribute('src');
        image.hidden = true;
      }
    }

    const cta = $('hero-cta');
    if (cta) {
      cta.href = eventUrl(event);
      cta.setAttribute('aria-label', 'Descubrir más sobre ' + event.titulo);
      cta.classList.remove('opacity-50', 'pointer-events-none');
      cta.removeAttribute('aria-disabled');
    }
    animateFeaturedContent();
  }

  function renderRelatedCards(event) {
    const section = $('actividad-relacionada');
    const list = $('actividad-relacionada-tarjetas');
    const activeCards = (event.tarjetas || []).filter(card => card.activo).sort((a, b) => a.orden - b.orden);
    if (!section || !list || !activeCards.length) return;
    setText('actividad-relacionada-intro', event.descripcion || 'Información y detalles de la actividad destacada.');
    list.replaceChildren();

    activeCards.slice(0, 6).forEach(card => {
      const article = make('article', 'flex h-full flex-col overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-white shadow-sm');
      if (card.tipo === 'IMAGEN' && card.media_url) {
        const img = make('img', 'h-52 w-full object-cover');
        img.src = card.media_url;
        img.alt = card.texto_alternativo || card.titulo || 'Imagen de la actividad';
        img.loading = 'lazy';
        article.appendChild(img);
      }
      const body = make('div', 'flex flex-1 flex-col p-6');
      if (card.tipo === 'CIFRA' && card.valor_destacado) body.appendChild(make('p', 'mb-3 text-4xl font-extrabold text-light-primary', card.valor_destacado));
      body.appendChild(make('h3', 'text-lg font-bold text-light-on-surface', card.titulo || 'Información de la actividad'));
      if (card.contenido) body.appendChild(make('p', 'mt-2 whitespace-pre-line text-sm leading-6 text-light-on-surface-variant', card.contenido));
      if (card.tipo === 'LISTA' && Array.isArray(card.items) && card.items.length) {
        const listItems = make('ul', 'mt-4 flex flex-col gap-2');
        card.items.forEach(item => listItems.appendChild(make('li', 'flex gap-2 text-sm text-light-on-surface-variant', '• ' + item.contenido)));
        body.appendChild(listItems);
      }
      body.appendChild(make('span', 'mt-auto pt-5 text-xs font-semibold uppercase tracking-wide text-light-primary', 'Actividad CREDIA'));
      article.appendChild(body);
      list.appendChild(article);
    });
    section.hidden = false;
  }

  async function loadRelatedCards(event) {
    if (!event.slug) return;
    try {
      const result = await api.get('/api/public/events/' + encodeURIComponent(event.slug), { auth: false });
      renderRelatedCards(result.data);
    } catch (error) {
      console.warn('No se pudo cargar el contenido adicional de la actividad destacada:', error);
    }
  }

  async function loadUpcomingDates() {
    const container = $('proximas-fechas-lista');
    if (!container) return;
    const todayKey = dateKey(today());
    const upcoming = [];
    try {
      for (let offset = 0; offset < 12 && upcoming.length < 3; offset += 1) {
        const monthDate = new Date(today().getFullYear(), today().getMonth() + offset, 1);
        const month = monthDate.getFullYear() + '-' + pad(monthDate.getMonth() + 1);
        const result = await api.get('/api/public/calendar?month=' + month, { auth: false });
        const entries = Array.isArray(result.data) ? result.data : [];
        upcoming.push(...entries.filter(event => event.fecha_calendario >= todayKey));
      }
      upcoming.sort((a, b) => a.fecha_calendario.localeCompare(b.fecha_calendario) || a.titulo.localeCompare(b.titulo));
      const unique = [];
      const seen = new Set();
      for (const event of upcoming) {
        const key = event.slug + '|' + event.fecha_calendario;
        if (!seen.has(key)) { seen.add(key); unique.push(event); }
      }
      container.replaceChildren();
      if (!unique.length) {
        container.appendChild(make('p', 'col-span-full rounded-xl bg-gris-claro p-6 text-sm text-light-on-surface-variant', 'Todavía no hay próximas fechas publicadas. Vuelve pronto para descubrir nuevas actividades.'));
        return;
      }
      unique.slice(0, 3).forEach((event, index) => {
        const link = make('a', 'group flex h-full flex-col overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary');
        link.href = eventUrl(event);
        if (event.portada_url) {
          const img = make('img', 'h-48 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]');
          img.src = event.portada_url;
          img.alt = event.portada_alt || event.titulo;
          img.loading = 'lazy';
          link.appendChild(img);
        } else {
          link.appendChild(make('div', 'flex h-32 items-center justify-center bg-celeste-soft text-4xl font-extrabold text-light-primary', String(parseDate(event.fecha_calendario).getDate())));
        }
        const body = make('div', 'flex flex-1 flex-col p-5');
        const date = parseDate(event.fecha_calendario);
        body.appendChild(make('span', 'font-mono text-xs font-semibold uppercase tracking-wide text-light-primary', formatDate(date, { day: '2-digit', month: 'short', year: 'numeric' })));
        body.appendChild(make('h3', 'mt-2 text-lg font-bold leading-snug text-light-on-surface', event.titulo));
        if (event.descripcion || event.etiqueta) body.appendChild(make('p', 'mt-2 line-clamp-3 text-sm leading-6 text-light-on-surface-variant', event.descripcion || event.etiqueta));
        body.appendChild(make('span', 'mt-auto pt-5 text-sm font-bold text-light-primary', 'Descubrir más →'));
        link.appendChild(body);
        container.appendChild(link);
      });
    } catch (error) {
      console.error('No se pudieron cargar las próximas fechas:', error);
      container.replaceChildren(make('p', 'col-span-full rounded-xl bg-gris-claro p-6 text-sm text-light-on-surface-variant', 'No fue posible cargar las próximas fechas. Puedes consultarlas en el calendario.'));
    }
  }

  async function loadFeaturedEvent() {
    const todayKey = dateKey(today());
    const events = [];
    try {
      for (let offset = 0; offset < 12; offset += 1) {
        const monthDate = new Date(today().getFullYear(), today().getMonth() + offset, 1);
        const month = monthDate.getFullYear() + '-' + pad(monthDate.getMonth() + 1);
        const result = await api.get('/api/public/calendar?month=' + month, { auth: false });
        const monthEvents = Array.isArray(result.data) ? result.data : [];
        events.push(...monthEvents.filter(event => event.fecha_calendario >= todayKey));
        if (events.length) break;
      }
      events.sort((a, b) => a.fecha_calendario.localeCompare(b.fecha_calendario) || a.titulo.localeCompare(b.titulo));
      if (events.length) {
        setFeaturedEvent(events[0]);
        await loadRelatedCards(events[0]);
      } else {
        setText('hero-etiqueta-tema', 'Calendario ambiental');
        setText('hero-titulo', 'Próximamente en CREDIA');
        setText('hero-introduccion', 'Estamos preparando nuevas fechas y actividades. Explora el calendario para conocer las próximas publicaciones.');
        const cta = $('hero-cta');
        if (cta) cta.href = 'calendario.html';
        animateFeaturedContent();
      }
    } catch (error) {
      console.error('No se pudo cargar la fecha destacada de CREDIA:', error);
      setText('hero-etiqueta-tema', 'Calendario ambiental');
      setText('hero-titulo', 'Próximamente en CREDIA');
      setText('hero-introduccion', 'Explora el calendario para conocer las próximas fechas y actividades de CREDIA.');
    }
  }

  setCurrentHeaderDate();
  loadFeaturedEvent();
  loadUpcomingDates();
})();