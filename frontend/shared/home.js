(function () {
    const api = window.CrediaAPI; const list = document.getElementById('home-upcoming-list'); if (!api || !list) return;
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const pad = n => String(n).padStart(2, '0');
    const fmt = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('es-HN', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(); };
    async function load() {
        try {
            const now = new Date(); const month = now.getFullYear() + '-' + pad(now.getMonth() + 1);
            const result = await api.get('/api/public/calendar?month=' + month, { auth: false });
            let events = (result.data || []).filter(e => e.fecha_calendario >= now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())).slice(0, 3);
            if (!events.length) { const next = new Date(now.getFullYear(), now.getMonth() + 1, 1); const m = next.getFullYear() + '-' + pad(next.getMonth() + 1); const r = await api.get('/api/public/calendar?month=' + m, { auth: false }); events = r.data || []; }
            list.replaceChildren();
            if (!events.length) { list.appendChild(make('p', 'text-sm text-light-on-surface-variant', 'No hay próximas actividades publicadas.')); return; }
            for (const e of events) {
                const a = make('a', 'rounded-xl bg-verde-soft overflow-hidden flex flex-col hover:scale-[1.01] transition-transform'); a.href = '../credia_d_a_mundial_de_la_biodiversidad/code.html?' + new URLSearchParams({ slug: e.slug, date: e.fecha_calendario, from: e.fecha_calendario.slice(0, 7) });
                if (e.portada_url) { const img = make('img', 'w-full aspect-[16/10] object-cover'); img.src = e.portada_url; img.alt = e.titulo; img.loading = 'lazy'; a.appendChild(img); }
                const body = make('div', 'p-gutter-md flex flex-col gap-1'); body.appendChild(make('span', 'font-mono text-mono-sm text-light-secondary', fmt(e.fecha_calendario))); body.appendChild(make('h3', 'font-title text-title-md text-light-on-surface', e.titulo)); body.appendChild(make('p', 'font-body text-body-sm text-light-on-surface-variant', e.categoria || 'Actividad')); a.appendChild(body); list.appendChild(a);
            }
        } catch (error) { list.replaceChildren(make('p', 'text-sm text-red-700', 'No se pudieron cargar las próximas fechas: ' + error.message)); }
    }
    load();
})();