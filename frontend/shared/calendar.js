(function () {
    const api = window.CrediaAPI, grid = document.getElementById('calendario-grid'); if (!api || !grid) return;
    const headerDate = document.getElementById('header-fecha-corta'); if (headerDate) headerDate.textContent = new Date().toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
    const $ = id => document.getElementById(id), params = new URLSearchParams(location.search), now = new Date();
    let month = new Date(now.getFullYear(), now.getMonth(), 1), selected = params.get('date') || iso(now), events = [];
    if (/^\d{4}-\d{2}$/.test(params.get('month') || '')) { const p = params.get('month').split('-').map(Number); month = new Date(p[0], p[1] - 1, 1); }
    else if (/^\d{4}-\d{2}-\d{2}$/.test(selected)) { const p = selected.split('-').map(Number); month = new Date(p[0], p[1] - 1, 1); }
    function pad(n) { return String(n).padStart(2, '0'); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function monthKey() { return month.getFullYear() + '-' + pad(month.getMonth() + 1); }
    function fmt(s, opt) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('es-HN', opt || { day: 'numeric', month: 'long', year: 'numeric' }); }
    function make(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
    function eventUrl(e, date) { return 'detalle-actividad.html?' + new URLSearchParams({ slug: e.slug, date, from: monthKey() }); }
    function renderGrid() {
        $('mes-titulo').textContent = month.toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
        const summary = $('mes-titulo').nextElementSibling; if (summary) summary.textContent = events.length + ' actividades publicadas este mes';
        grid.replaceChildren(); const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7, total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        for (let i = 0; i < offset; i++)grid.appendChild(make('span', 'h-10'));
        for (let d = 1; d <= total; d++) {
            const date = monthKey() + '-' + pad(d), count = events.filter(e => e.fecha_calendario === date).length;
            const b = make('button', 'cal-day h-10 w-10 mx-auto rounded-full flex items-center justify-center text-body-md font-body ' + (count ? 'bg-verde text-light-on-surface' : 'text-light-on-surface hover:bg-light-surface') + (date === selected ? ' selected' : ''), String(d));
            b.type = 'button'; b.setAttribute('aria-label', fmt(date) + (count ? ', ' + count + ' actividades' : '')); b.setAttribute('aria-pressed', date === selected ? 'true' : 'false'); if (count) b.classList.add('has-events');
            b.addEventListener('click', () => { selected = date; renderGrid(); renderSelected(); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); }); grid.appendChild(b);
        }
    }
    async function loadUpcomingDates() {
        const currentList = $('fechas-mes-lista'), laterList = $('otras-fechas-lista');
        if (!currentList || !laterList) return;
        currentList.replaceChildren(); laterList.replaceChildren();
        const monthLabel = month.toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
        $('fechas-mes-titulo').textContent = 'Fechas de ' + monthLabel;
        $('otras-fechas-titulo').textContent = 'Fechas posteriores';
        const all = [], seen = new Set();
        for (let offset = 0; offset < 12; offset++) {
            const cursor = new Date(month.getFullYear(), month.getMonth() + offset, 1);
            const key = cursor.getFullYear() + '-' + pad(cursor.getMonth() + 1);
            try {
                const result = await api.get('/api/public/calendar?month=' + key, { auth: false });
                (result.data || []).forEach(event => {
                    const uniqueKey = event.slug + '|' + event.fecha_calendario;
                    if (!seen.has(uniqueKey) && event.fecha_calendario >= iso(month)) {
                        seen.add(uniqueKey); all.push(event);
                    }
                });
            } catch (error) {
                console.warn('No se pudieron cargar las fechas de ' + key + ':', error);
            }
        }
        all.sort((a,b) => a.fecha_calendario.localeCompare(b.fecha_calendario) || a.titulo.localeCompare(b.titulo));
        upcomingEvents = all;
        upcomingLoadedFor = monthKey();
        const thisMonth = all.filter(event => event.fecha_calendario.slice(0,7) === monthKey());
        const later = all.filter(event => event.fecha_calendario.slice(0,7) !== monthKey());
        function renderList(target, items, emptyText) {
            if (!items.length) {
                target.appendChild(make('p', 'rounded-xl bg-gris-claro px-4 py-4 text-sm text-light-on-surface-variant', emptyText));
                return;
            }
            items.forEach(event => {
                const link = make('a', 'group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-light-outline-variant/60 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary');
                link.href = eventUrl(event, event.fecha_calendario);
                if (event.portada_url) {
                    const image = make('img', 'h-48 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]');
                    image.src = event.portada_url;
                    image.alt = event.portada_alt || event.titulo;
                    image.loading = 'lazy';
                    image.decoding = 'async';
                    image.addEventListener('error', () => { image.remove(); }, { once: true });
                    link.appendChild(image);
                } else {
                    const placeholder = make('div', 'flex h-48 w-full items-center justify-center bg-celeste-soft text-5xl font-extrabold text-light-primary', event.fecha_calendario.slice(8,10));
                    placeholder.setAttribute('aria-hidden', 'true');
                    link.appendChild(placeholder);
                }
                const info = make('div', 'flex flex-1 flex-col p-5');
                const date = new Date(event.fecha_calendario + 'T12:00:00');
                info.appendChild(make('span', 'font-mono text-xs font-semibold uppercase tracking-wide text-light-primary', date.toLocaleDateString('es-HN',{day:'2-digit',month:'short',year:'numeric'})));
                info.appendChild(make('h4', 'mt-2 text-lg font-bold leading-snug text-light-on-surface', event.titulo));
                info.appendChild(make('p', 'mt-1 text-sm text-light-on-surface-variant', event.categoria || 'Actividad'));
                if (event.descripcion) info.appendChild(make('p', 'mt-2 line-clamp-3 text-sm leading-6 text-light-on-surface-variant', event.descripcion));
                info.appendChild(make('span', 'mt-auto pt-5 text-sm font-bold text-light-primary', 'Descubrir más →'));
                link.appendChild(info);
                target.appendChild(link);
            });
        }
        renderList(currentList, thisMonth, 'No hay actividades publicadas para este mes.');
        renderList(laterList, later, 'Todavía no hay otras fechas publicadas.');
        if (!events.some(event => event.fecha_calendario === selected)) renderSelected();
    }
    let upcomingEvents = [];
    let upcomingLoadedFor = '';

    function renderSelected() {
        const matches = events.filter(e => e.fecha_calendario === selected);
        const nextEvent = upcomingEvents.find(e => e.fecha_calendario >= selected);
        const first = matches[0] || nextEvent;
        const usingNextEvent = !matches.length && !!nextEvent;
        const detailCard = document.querySelector('[data-component-id="card-action"]');
        const emptyState = $('sin-evento');
        if (detailCard) detailCard.hidden = !first;
        if (emptyState) emptyState.hidden = !!first;
        if (!first) {
            if (upcomingLoadedFor !== monthKey()) loadUpcomingDates();
            return;
        }
        $('card-fecha').textContent = usingNextEvent
            ? 'Próxima fecha · ' + fmt(first.fecha_calendario)
            : fmt(selected);
        const title = $('seleccion-titulo'), desc = $('card-desc'), img = $('card-img'), category = $('card-category');
        const view = document.querySelector('[data-component-id="card-action"] a[href]');
        title.textContent = first.titulo;
        desc.textContent = first.descripcion || first.etiqueta || 'Consulta los detalles de esta actividad publicada por CREDIA.';
        category.textContent = usingNextEvent ? 'Próxima actividad' : (first.categoria || 'Actividad');
        if (first.portada_url) { img.src = first.portada_url; img.alt = first.titulo; img.hidden = false; }
        else img.hidden = true;
        if (view) { view.href = eventUrl(first, first.fecha_calendario); view.hidden = false; }
        const add = $('btn-agregar-evento'); if (add) add.hidden = true;
    }
    async function load() { $('mes-titulo').textContent = 'Cargando calendario...'; try { const result = await api.get('/api/public/calendar?month=' + monthKey(), { auth: false }); events = result.data || []; if (selected.slice(0, 7) !== monthKey()) selected = iso(month); renderGrid(); renderSelected(); } catch (error) { $('mes-titulo').textContent = 'No se pudo cargar el calendario'; const status = make('p', 'mt-3 text-sm text-red-700', error.message); grid.parentElement.appendChild(status); } }
    $('btn-prev-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    $('btn-next-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    load();
})();