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
        const cards = [...document.querySelectorAll('[data-component-id^="card-proxima-"]')];
        const upcoming = [], seen = new Set();
        for (let offset = 0; offset < 6 && upcoming.length < cards.length; offset++) {
            const cursor = new Date(Number(selected.slice(0,4)), Number(selected.slice(5,7)) - 1 + offset, 1);
            const key = cursor.getFullYear() + '-' + pad(cursor.getMonth() + 1);
            try {
                const result = await api.get('/api/public/calendar?month=' + key, { auth: false });
                (result.data || []).filter(e => e.fecha_calendario >= selected).forEach(e => {
                    const uniqueKey = e.slug + '|' + e.fecha_calendario;
                    if (!seen.has(uniqueKey)) { seen.add(uniqueKey); upcoming.push(e); }
                });
            } catch (error) { console.warn('No se pudieron cargar las próximas fechas:', error); }
        }
        upcoming.sort((a,b) => a.fecha_calendario.localeCompare(b.fecha_calendario) || a.titulo.localeCompare(b.titulo));
        cards.forEach((card, i) => {
            const event = upcoming[i]; card.hidden = !event; if (!event) return;
            card.href = eventUrl(event, event.fecha_calendario);
            const spans = card.querySelectorAll('span,h3,p');
            if (spans[0]) spans[0].textContent = fmt(event.fecha_calendario, { day: '2-digit', month: 'short' }).toUpperCase();
            if (spans[1]) spans[1].textContent = event.titulo;
            if (spans[2]) spans[2].textContent = event.categoria || 'Actividad';
            const picture = card.querySelector('img');
            if (picture) { picture.hidden = !event.portada_url; if (event.portada_url) { picture.src = event.portada_url; picture.alt = event.titulo; } }
        });
    }
    function renderSelected() {
        const matches = events.filter(e => e.fecha_calendario === selected), first = matches[0];
        const detailCard = document.querySelector('[data-component-id="card-action"]');
        const emptyState = $('sin-evento');
        if (detailCard) detailCard.hidden = !first;
        if (emptyState) emptyState.hidden = !!first;
        if (!first) { loadUpcomingDates(); return; }
        $('card-fecha').textContent = fmt(selected);
        const title = $('seleccion-titulo'), desc = $('card-desc'), img = $('card-img'), category = $('card-category');
        const view = document.querySelector('[data-component-id="card-action"] a[href]');
        title.textContent = first.titulo;
        desc.textContent = first.descripcion || first.etiqueta || 'Consulta los detalles de esta actividad publicada por CREDIA.';
        category.textContent = first.categoria || 'Actividad';
        if (first.portada_url) { img.src = first.portada_url; img.alt = first.titulo; img.hidden = false; } else img.hidden = true;
        if (view) { view.href = eventUrl(first, selected); view.hidden = false; }
        loadUpcomingDates();
        const add = $('btn-agregar-evento'); if (add) add.hidden = true;
    }
    async function load() { $('mes-titulo').textContent = 'Cargando calendario...'; try { const result = await api.get('/api/public/calendar?month=' + monthKey(), { auth: false }); events = result.data || []; if (selected.slice(0, 7) !== monthKey()) selected = iso(month); renderGrid(); renderSelected(); } catch (error) { $('mes-titulo').textContent = 'No se pudo cargar el calendario'; const status = make('p', 'mt-3 text-sm text-red-700', error.message); grid.parentElement.appendChild(status); } }
    $('btn-prev-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    $('btn-next-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    load();
})();