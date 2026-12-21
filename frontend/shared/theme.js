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
      button.querySelectorAll('[data-theme-icon]').forEach(icon=>{
        // El icono del header usa un único SVG sin valor; actualizamos su dibujo.
        if(!icon.dataset.themeIcon){
          icon.innerHTML=icons[preference];
          icon.classList.add('is-active');
        }else{
          const active=icon.dataset.themeIcon===preference;
          icon.classList.toggle('is-active',active);
        }
        icon.setAttribute('aria-hidden','true');
      });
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
        '<div class="credia-footer-brand"><strong>CREDIA</strong><p>Centro Regional de Documentación e Interpretación Ambiental · La Ceiba, Atlántida, Honduras.</p><a class="credia-footer-map" href="https://maps.app.goo.gl/B2XG6MuYPaXdRALHA" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.5"></circle></svg><span>Ver ubicación en Google Maps</span></a></div>'+
        '<div><h2>Explora</h2><ul><li><a href="index.html">Inicio</a></li><li><a href="index.html#calendario">Calendario ambiental</a></li><li><a href="https://credia.hn/es" target="_blank" rel="noopener noreferrer">Sitio institucional</a></li></ul></div>'+
        '<div class="credia-footer-social"><h2>Síguenos</h2><div class="credia-social-links">'+
          '<a href="https://www.facebook.com/crediahonduras" target="_blank" rel="noopener noreferrer" aria-label="Facebook CREDIA" title="Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3c-3 0-5 2-5 5v2H6v4h3v5h4v-5h3l1-4h-4V9c0-.7.3-1 1-1Z"></path></svg></a>'+
          '<a href="https://www.instagram.com/crediahn_/" target="_blank" rel="noopener noreferrer" aria-label="Instagram CREDIA" title="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="18" cy="6" r="1" class="credia-social-fill"></circle></svg></a>'+
          '<a href="https://www.youtube.com/@CrediaSocial" target="_blank" rel="noopener noreferrer" aria-label="YouTube CREDIA" title="YouTube"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12s0-4-1-5-9-1-9-1-8 0-9 1-1 5-1 5 0 4 1 5 9 1 9 1 8 0 9-1 1-5 1-5Z"></path><path d="m10 9 5 3-5 3Z" class="credia-social-play"></path></svg></a>'+
        '</div></div>'+
      '</div><div class="credia-footer-bottom"><span>© '+new Date().getFullYear()+' CREDIA · Calendario Ambiental</span><button type="button" class="credia-theme-toggle credia-theme-toggle-icon" data-theme-toggle aria-label="Cambiar tema" title="Tema del sistema"><span class="credia-theme-icon-stack" aria-hidden="true"><svg data-theme-icon="light" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg><svg data-theme-icon="dark" viewBox="0 0 24 24"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg><svg data-theme-icon="system" viewBox="0 0 24 24"><rect width="20" height="14" x="2" y="3" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg></span></button></div>'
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