
(function(){
  const KEY='credia-calendar-theme';
  const root=document.documentElement;
  let saved='light';
  try{saved=localStorage.getItem(KEY)||'light'}catch(_){}
  function apply(theme){
    const dark=theme==='dark';
    root.classList.toggle('theme-dark',dark);
    root.dataset.theme=dark?'dark':'light';
    const button=document.querySelector('.credia-theme-toggle');
    if(button){
      button.setAttribute('aria-pressed',String(dark));
      button.setAttribute('aria-label',dark?'Cambiar a modo claro':'Cambiar a modo oscuro');
      const label=button.querySelector('[data-theme-label]');
      if(label)label.textContent=dark?'Modo oscuro':'Modo claro';
      const icon=button.querySelector('[data-theme-icon]');
      if(icon)icon.textContent=dark?'☾':'☼';
    }
  }
  function buildFooter(){
    let footer=document.querySelector('footer');
    if(!footer){footer=document.createElement('footer');document.body.appendChild(footer)}
    footer.className='credia-footer';
    footer.innerHTML=
      '<div class="credia-footer-grid">'+
        '<div class="credia-footer-brand"><strong>CREDIA</strong><p>Centro Regional de Documentación e Interpretación Ambiental. Inspirando la conservación a través del conocimiento y la participación en el Caribe hondureño.</p></div>'+
        '<div><h2>Explora</h2><ul><li><a href="index.html">Inicio</a></li><li><a href="calendario.html">Calendario ambiental</a></li><li><a href="https://credia.hn/es">Sitio institucional</a></li></ul></div>'+
        '<div><h2>Conoce CREDIA</h2><ul><li><a href="https://credia.hn/es">Quiénes somos</a></li><li><a href="https://credia.hn/es">Proyectos e iniciativas</a></li><li><a href="https://credia.hn/es">Noticias y actualidad</a></li></ul></div>'+
        '<div><h2>Información</h2><ul><li><span>La Ceiba, Atlántida</span></li><li><span>Honduras</span></li><li><a href="https://credia.hn/es">Contacto institucional</a></li></ul><div style="margin-top:18px"><button type="button" class="credia-theme-toggle" aria-pressed="false"><span data-theme-icon aria-hidden="true">☼</span><span data-theme-label>Modo claro</span></button></div></div>'+
      '</div><div class="credia-footer-bottom"><span>© '+new Date().getFullYear()+' CREDIA · Calendario Ambiental</span><a href="https://credia.hn/es">Visitar credia.hn</a></div>';
    const toggle=footer.querySelector('.credia-theme-toggle');
    if(toggle)toggle.addEventListener('click',function(){
      const next=root.classList.contains('theme-dark')?'light':'dark';
      try{localStorage.setItem(KEY,next)}catch(_){}
      apply(next);
    });
  }
  function init(){if(!document.body.hasAttribute('data-no-footer'))buildFooter();apply(saved)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
