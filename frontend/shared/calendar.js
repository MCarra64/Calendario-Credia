(function () {
    const api = window.CrediaAPI, grid = document.getElementById('calendario-grid'); if (!api || !grid) return;
    const $ = id => document.getElementById(id), params = new URLSearchParams(location.search), now = new Date();
    let month = new Date(now.getFullYear(), now.getMonth(), 1), selected = params.get('date') || iso(now), events = [];
    if (/^\d{4}-\d{2}$/.test(params.get('month') || '')) { const p = params.get('month').split('-').map(Number); month = new Date(p[0], p[1] - 1, 1); }
    else if (/^\d{4}-\d{2}-\d{2}$/.test(selected)) { const p = selected.split('-').map(Number); month = new Date(p[0], p[1] - 1, 1); }
    function pad(n) { return String(n).padStart(2, '0'); }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function monthKey() { return month.getFullYear() + '-' + pad(month.getMonth() + 1); }
    function fmt(s, opt) { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('es-HN', opt || { day: 'numeric', month: 'long', year: 'numeric' }); }
    function make(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
    function eventUrl(e, date) { return '../credia_d_a_mundial_de_la_biodiversidad/code.html?' + new URLSearchParams({ slug: e.slug, date, from: monthKey() }); }
    function renderGrid() {
        $('mes-titulo').textContent = month.toLocaleDateString('es-HN', { month: 'long', year: 'numeric' });
        const summary = $('mes-titulo').nextElementSibling; if (summary) summary.textContent = events.length + ' actividades publicadas este mes';
        grid.replaceChildren(); const offset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7, total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        for (let i = 0; i < offset; i++)grid.appendChild(make('span', 'h-10'));
        for (let d = 1; d <= total; d++) {
            const date = monthKey() + '-' + pad(d), count = events.filter(e => e.fecha_calendario === date).length;
            const b = make('button', 'cal-day h-10 w-10 mx-auto rounded-full flex items-center justify-center text-body-md font-body ' + (count ? 'bg-verde-soft' : 'text-light-on-surface hover:bg-light-surface') + (date === selected ? ' selected' : ''), String(d));
            b.type = 'button'; b.setAttribute('aria-label', fmt(date) + (count ? ', ' + count + ' actividades' : '')); b.setAttribute('aria-pressed', date === selected ? 'true' : 'false'); if (count) b.classList.add('has-events');
            b.addEventListener('click', () => { selected = date; renderGrid(); renderSelected(); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); }); grid.appendChild(b);
        }
    }
    function renderSelected() {
        const matches = events.filter(e => e.fecha_calendario === selected), first = matches[0];
        $('card-fecha').textContent = fmt(selected);
        const title = $('seleccion-titulo'), desc = $('card-desc'), img = $('card-img'), category = $('card-category');
        const view = document.querySelector('[data-component-id="card-action"] a[href]');
        if (first) {
            title.textContent = first.titulo; desc.textContent = first.descripcion || first.etiqueta || 'Consulta los detalles de esta actividad publicada por CREDIA.'; category.textContent = first.categoria || 'Actividad';
            if (first.portada_url) { img.src = first.portada_url; img.alt = first.titulo; img.hidden = false; } else img.hidden = true;
            if (view) { view.href = eventUrl(first, selected); view.hidden = false; }
        } else { title.textContent = 'No hay actividades para esta fecha'; desc.textContent = 'Selecciona otra fecha para consultar las actividades publicadas.'; category.textContent = 'Sin actividad'; img.hidden = true; if (view) view.hidden = true; }
        const cards = [...document.querySelectorAll('[data-component-id^="card-proxima-"]')], upcoming = events.filter(e => e.fecha_calendario >= selected).slice(0, cards.length);
        cards.forEach((card, i) => { const e = upcoming[i]; card.hidden = !e; if (!e) return; card.href = eventUrl(e, e.fecha_calendario); const spans = card.querySelectorAll('span,h3,p'); if (spans[0]) spans[0].textContent = fmt(e.fecha_calendario, { day: '2-digit', month: 'short' }).toUpperCase(); if (spans[1]) spans[1].textContent = e.titulo; if (spans[2]) spans[2].textContent = e.categoria || 'Actividad'; const picture = card.querySelector('img'); if (picture) { picture.hidden = !e.portada_url; if (e.portada_url) { picture.src = e.portada_url; picture.alt = e.titulo; } } });
        const add = $('btn-agregar-evento'); if (add) add.hidden = true;
    }
    async function load() { $('mes-titulo').textContent = 'Cargando calendario...'; try { const result = await api.get('/api/public/calendar?month=' + monthKey(), { auth: false }); events = result.data || []; if (selected.slice(0, 7) !== monthKey()) selected = iso(month); renderGrid(); renderSelected(); } catch (error) { $('mes-titulo').textContent = 'No se pudo cargar el calendario'; const status = make('p', 'mt-3 text-sm text-red-700', error.message); grid.parentElement.appendChild(status); } }
    $('btn-prev-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    $('btn-next-mes').addEventListener('click', () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); selected = iso(month); history.replaceState(null, '', '?month=' + monthKey() + '&date=' + selected); load(); });
    load();
})();