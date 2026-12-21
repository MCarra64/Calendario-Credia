(function(){
  const KEY='credia-calendar-theme';
  const root=document.documentElement;
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  let preference='system';
  try{preference=localStorage.getItem(KEY)||'system'}catch(_){}
  const icons={
    system:'<rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path>',
    light:'<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>',
    dark:'<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"></path>'
  };
  function effectiveTheme(){return preference==='system'?(media.matches?'dark':'light'):preference}
  function apply(){
    const theme=effectiveTheme(),dark=theme==='dark';
    root.classList.toggle('theme-dark',dark);
    root.dataset.theme=theme;
    document.querySelectorAll('[data-theme-toggle]').forEach(button=>{
      const icon=button.querySelector('[data-theme-icon]');
      if(icon)icon.innerHTML=icons[preference];
      const labels={system:'Tema del sistema',light:'Tema claro',dark:'Tema oscuro'};
      button.setAttribute('aria-label',labels[preference]+'; cambiar tema');
      button.title=labels[preference]+' · clic para cambiar';
      button.setAttribute('aria-pressed',String(preference==='dark'));
      button.dataset.themePreference=preference;
    });
    document.querySelectorAll('[data-logo-light]').forEach(img=>img.hidden=dark);
    document.querySelectorAll('[data-logo-dark]').forEach(img=>img.hidden=!dark);
  }
  function cycle(){
    preference=preference==='system'?'light':preference==='light'?'dark':'system';
    try{localStorage.setItem(KEY,preference)}catch(_){}
    apply();
  }
  function buildFooter(){
    if(document.body.hasAttribute('data-no-footer'))return;
    let footer=document.querySelector('footer');
    if(!footer){footer=document.createElement('footer');document.body.appendChild(footer)}
    footer.className='credia-footer';
    footer.innerHTML=
      '<div class="credia-footer-grid">'+
        '<div class="credia-footer-brand"><strong>CREDIA</strong><p>Centro Regional de Documentación e Interpretación Ambiental. Inspirando la conservación a través del conocimiento y la participación en el Caribe hondureño.</p></div>'+
        '<div><h2>Explora</h2><ul><li><a href="index.html">Inicio</a></li><li><a href="calendario.html">Calendario ambiental</a></li><li><a href="https://credia.hn/es">Sitio institucional</a></li></ul></div>'+
        '<div><h2>Conoce CREDIA</h2><ul><li><a href="https://credia.hn/es">Quiénes somos</a></li><li><a href="https://credia.hn/es">Proyectos e iniciativas</a></li><li><a href="https://credia.hn/es">Noticias y actualidad</a></li></ul></div>'+
        '<div><h2>Información</h2><ul><li><span>La Ceiba, Atlántida</span></li><li><span>Honduras</span></li><li><a href="https://credia.hn/es">Contacto institucional</a></li></ul><div style="margin-top:18px"><button type="button" class="credia-theme-toggle credia-theme-toggle-icon" data-theme-toggle aria-label="Cambiar tema" title="Tema del sistema"><svg data-theme-icon viewBox="0 0 24 24" aria-hidden="true"></svg></button></div></div>'+
      '</div><div class="credia-footer-bottom"><span>© '+new Date().getFullYear()+' CREDIA · Calendario Ambiental</span><a href="https://credia.hn/es">Visitar credia.hn</a></div>';
  }
  function initAnimations(){
    const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduceMotion)return;
    const selectors=['header.credia-shared-header','header.credia-wide-header','header.editor-context-header','#portada','#actividad-relacionada','#proximas-fechas','body.page-calendar main > section','body.page-calendar main > div','#calendario-grid','#event-cover','#event-content > section','#event-content > div','#event-cards > *','#actividad-relacionada-tarjetas > *','#proximas-fechas-lista > *','#fechas-mes-lista > *','#otras-fechas-lista > *','#events-list > *','.editor-intro','.editor-section','.editor-preview-card','.editor-action-dock','body[data-no-footer] main > section','.credia-footer'];
    const selector=selectors.join(',');
    if(!('IntersectionObserver' in window)){document.querySelectorAll(selector).forEach(el=>el.classList.add('is-visible'));return}
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -42px 0px'});
    function prepare(el){
      if(!(el instanceof HTMLElement)||el.classList.contains('credia-reveal'))return;
      const isHeader=el.matches('header'),isImage=el.matches('#portada,#event-cover')||!!el.querySelector(':scope > img, .editorial-photo-stage img');
      el.classList.add('credia-reveal');
      if(isHeader)el.classList.add('credia-reveal-header');
      if(isImage)el.classList.add('credia-reveal-image');
      if(el.matches('#actividad-relacionada-tarjetas > *,#proximas-fechas-lista > *,#fechas-mes-lista > *,#otras-fechas-lista > *,#events-list > *,#event-cards > *,.editor-section')){
        const siblings=Array.from(el.parentElement.children),index=siblings.indexOf(el);
        el.style.setProperty('--credia-reveal-delay',Math.min(index,6)*75+'ms');
        if(el.matches('article,a,.editor-section'))el.classList.add('credia-reveal-card');
      }
      observer.observe(el);
    }
    function scan(scope){if(scope instanceof HTMLElement&&scope.matches(selector))prepare(scope);if(scope&&scope.querySelectorAll)scope.querySelectorAll(selector).forEach(prepare)}
    scan(document);
    new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)scan(node)}))).observe(document.body,{childList:true,subtree:true});
  }
  function init(){
    buildFooter();
    apply();
    document.addEventListener('click',event=>{const button=event.target.closest('[data-theme-toggle]');if(button)cycle()});
    if(media.addEventListener)media.addEventListener('change',()=>{if(preference==='system')apply()});
    else if(media.addListener)media.addListener(()=>{if(preference==='system')apply()});
    initAnimations();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();