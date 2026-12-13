(function () {
  const api = window.CrediaAPI;
  const monthTitle = document.getElementById('mes-titulo');
  if (!monthTitle || !api) return;

  const monthSummary = document.getElementById('mes-resumen');
  const grid = document.getElementById('calendario-grid');
  const selectedTitle = document.getElementById('selected-date-title');
  const selectedSummary = document.getElementById('selected-date-summary');
  const selectedCount = document.getElementById('selected-count');
  const eventsContainer = document.getElementById('eventos-dia');
  const upcomingContainer = document.getElementById('proximas-fechas');
  const message = document.getElementById('calendar-message');
  const params = new URLSearchParams(window.location.search);
  const today = new Date();
  let monthDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = params.get('date') || isoDate(today);
  let events = [];

  if (/^\d{4}-\d{2}$/.test(params.get('month') || '')) {
    const p = params.get('month').split('-').map(Number);
    monthDate = new Date(p[0], p[1] - 1, 1);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
    const p = selectedDate.split('-').map(Number);
    monthDate = new Date(p[0], p[1] - 1, 1);
  }

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoDate(date) { return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()); }
  function monthParam() { return monthDate.getFullYear() + '-' + pad(monthDate.getMonth() + 1); }
  function parseIso(value) {
    const p = value.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function formatDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
    return parseIso(value).toLocaleDateString('es-HN', options);
  }
  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderCalendar() {
    monthTitle.textContent = monthDate.toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
    monthSummary.textContent = events.length + (events.length === 1 ? ' actividad registrada este mes' : ' actividades registradas este mes');
    grid.replaceChildren();

    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let i = 0; i < firstWeekday; i += 1) grid.appendChild(make('span', 'h-11'));

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = year + '-' + pad(month + 1) + '-' + pad(day);
      const dayEvents = events.filter((event) => event.fecha_calendario === date);
      const button = make('button', 'cal-day' + (dayEvents.length ? ' has-events' : '') + (date === selectedDate ? ' selected' : ''), String(day));
      button.type = 'button';
      button.setAttribute('aria-label', formatDate(date) + (dayEvents.length ? ', ' + dayEvents.length + ' actividad(es)' : ''));
      button.setAttribute('aria-pressed', date === selectedDate ? 'true' : 'false');
      button.addEventListener('click', () => {
        selectedDate = date;
        renderCalendar();
        renderSelectedDate();
        history.replaceState(null, '', '?month=' + monthParam() + '&date=' + selectedDate);
      });
      grid.appendChild(button);
    }
  }

  function renderSelectedDate() {
    selectedTitle.textContent = formatDate(selectedDate);
    const matches = events.filter((event) => event.fecha_calendario === selectedDate);
    selectedCount.textContent = String(matches.length);
    selectedSummary.textContent = matches.length
      ? 'Hay ' + matches.length + (matches.length === 1 ? ' actividad programada para esta fecha.' : ' actividades programadas para esta fecha.')
      : 'No hay actividades publicadas para esta fecha.';
    eventsContainer.replaceChildren();

    if (!matches.length) {
      eventsContainer.appendChild(make('div', 'rounded-2xl bg-gris-claro p-4 text-sm text-light-on-surface-variant', 'No hay actividades registradas. Prueba con otra fecha del calendario.'));
      return;
    }

    for (const event of matches) {
      const card = make('article', 'overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-white');
      if (event.portada_url) {
        const img = make('img', 'h-40 w-full object-cover');
        img.src = event.portada_url;
        img.alt = event.portada_alt || event.titulo || 'Imagen de la actividad';
        img.loading = 'lazy';
        card.appendChild(img);
      }
      const content = make('div', 'flex flex-col gap-2 p-4');
      content.appendChild(make('span', 'self-start rounded-full bg-verde-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wide', event.categoria || 'Actividad'));
      content.appendChild(make('h3', 'text-lg font-bold leading-snug', event.titulo));
      if (event.descripcion) content.appendChild(make('p', 'text-sm leading-6 text-light-on-surface-variant', event.descripcion));
      if (event.ubicacion) content.appendChild(make('p', 'text-xs font-medium text-light-primary', event.ubicacion));
      const link = make('a', 'mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-light-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-ink', 'Ver actividad');
      const query = new URLSearchParams({ slug: event.slug, date: selectedDate, from: monthParam() });
      link.href = '../credia_d_a_mundial_de_la_biodiversidad/code.html?' + query.toString();
      content.appendChild(link);
      card.appendChild(content);
      eventsContainer.appendChild(card);
    }
  }

  function renderUpcoming() {
    upcomingContainer.replaceChildren();
    const upcoming = events.filter((event) => event.fecha_calendario >= selectedDate).slice(0, 5);
    if (!upcoming.length) {
      upcomingContainer.appendChild(make('p', 'text-sm text-light-on-surface-variant', 'No hay más fechas publicadas en este mes.'));
      return;
    }
    for (const event of upcoming) {
      const link = make('a', 'flex items-center gap-3 rounded-xl bg-gris-claro p-3 transition hover:bg-celeste-soft');
      link.href = '../credia_d_a_mundial_de_la_biodiversidad/code.html?' + new URLSearchParams({ slug: event.slug, date: event.fecha_calendario, from: monthParam() }).toString();
      const dateBox = make('span', 'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-white');
      dateBox.appendChild(make('span', 'text-lg font-extrabold leading-none', String(parseIso(event.fecha_calendario).getDate())));
      dateBox.appendChild(make('span', 'mt-1 text-[9px] font-semibold uppercase text-light-primary', parseIso(event.fecha_calendario).toLocaleDateString('es-HN', { month: 'short' }).replace('.', '')));
      const textBox = make('span', 'min-w-0 flex-1');
      textBox.appendChild(make('span', 'block truncate text-sm font-semibold', event.titulo));
      textBox.appendChild(make('span', 'block text-xs text-light-on-surface-variant', event.categoria || 'Actividad'));
      link.append(dateBox, textBox);
      upcomingContainer.appendChild(link);
    }
  }

  async function loadMonth() {
    message.textContent = 'Consultando el calendario...';
    monthTitle.textContent = 'Cargando...';
    try {
      const result = await api.get('/api/public/calendar?month=' + encodeURIComponent(monthParam()), { auth: false });
      events = result.data || [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) || selectedDate.slice(0, 7) !== monthParam()) {
        selectedDate = events[0]?.fecha_calendario || isoDate(monthDate);
      }
      renderCalendar();
      renderSelectedDate();
      renderUpcoming();
      message.textContent = '';
    } catch (error) {
      events = [];
      renderCalendar();
      renderSelectedDate();
      renderUpcoming();
      message.textContent = error.message;
    }
  }

  document.getElementById('btn-prev-mes').addEventListener('click', () => {
    monthDate = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
    selectedDate = isoDate(monthDate);
    history.replaceState(null, '', '?month=' + monthParam() + '&date=' + selectedDate);
    loadMonth();
  });
  document.getElementById('btn-next-mes').addEventListener('click', () => {
    monthDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
    selectedDate = isoDate(monthDate);
    history.replaceState(null, '', '?month=' + monthParam() + '&date=' + selectedDate);
    loadMonth();
  });

  loadMonth();
})();
