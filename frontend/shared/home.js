(function () {
  const api = window.CrediaAPI;
  if (!api) return;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseDate = value => { const [y,m,d] = String(value).slice(0,10).split('-').map(Number); return new Date(y,m-1,d); };
  const formatDate = (date, options) => date.toLocaleDateString('es-HN', options);
  const monthKey = date => date.getFullYear() + '-' + pad(date.getMonth()+1);
  const eventUrl = event => 'detalle-actividad.html?' + new URLSearchParams({slug:event.slug,date:event.fecha_calendario,from:event.fecha_calendario.slice(0,7)});
  const make = (tag, cls, text) => { const el=document.createElement(tag); if(cls)el.className=cls; if(text!==undefined)el.textContent=text; return el; };
  let month = new Date(today().getFullYear(), today().getMonth(), 1);
  let monthEvents = [], yearEvents = [], monthRequest = 0, carouselSyncing = false;

  function setFeaturedEvent(event) {
    const date=parseDate(event.fecha_calendario);
    $('hero-dia-gigante').textContent=String(date.getDate());
    $('hero-anio').textContent=String(date.getFullYear());
    $('hero-mes').textContent=formatDate(date,{month:'long'});
    $('hero-fecha-completa').textContent=formatDate(date,{day:'2-digit',month:'2-digit',year:'numeric'});
    $('hero-dia-semana').textContent=formatDate(date,{weekday:'long'});
    $('hero-titulo').textContent=event.titulo;
    $('hero-introduccion').textContent=event.descripcion||event.etiqueta||'Conoce esta fecha y descubre las actividades que CREDIA ha preparado.';
    const image=$('hero-imagen');
    if(image){ if(event.portada_url){image.src=event.portada_url;image.alt=event.portada_alt||event.titulo;image.hidden=false;}else{image.removeAttribute('src');image.hidden=true;} }
    const cta=$('hero-cta');
    if(cta){cta.href=eventUrl(event);cta.setAttribute('aria-label','Descubrir más sobre '+event.titulo);}
    const hero=$('portada');
    if(hero){hero.classList.remove('hero-content-ready');requestAnimationFrame(()=>hero.classList.add('hero-content-ready'));}
  }
  async function loadFeaturedEvent(){
    try{
      const start=today(),found=[];
      for(let i=0;i<12&&!found.length;i++){
        const d=new Date(start.getFullYear(),start.getMonth()+i,1);
        const result=await api.get('/api/public/calendar?month='+monthKey(d),{auth:false});
        found.push(...(Array.isArray(result.data)?result.data:[]).filter(e=>e.fecha_calendario>=dateKey(start)));
      }
      found.sort((a,b)=>a.fecha_calendario.localeCompare(b.fecha_calendario));
      if(found.length)setFeaturedEvent(found[0]);
      else{$('hero-titulo').textContent='Próximamente en CREDIA';$('hero-introduccion').textContent='Estamos preparando nuevas fechas y actividades. Explora el calendario para conocer las próximas publicaciones.';$('hero-cta').href='#calendario';}
    }catch(error){console.error('No se pudo cargar la fecha destacada:',error);}
  }
  function renderGrid(){
    $('mes-titulo').textContent=formatDate(month,{month:'long',year:'numeric'});
    $('mes-resumen').textContent=monthEvents.length+' '+(monthEvents.length===1?'actividad publicada':'actividades publicadas');
    const grid=$('calendario-grid');grid.replaceChildren();
    const offset=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
    const total=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    for(let i=0;i<offset;i++)grid.appendChild(make('span','calendar-day-spacer',''));
    for(let day=1;day<=total;day++){
      const key=monthKey(month)+'-'+pad(day),matches=monthEvents.filter(e=>e.fecha_calendario===key);
      const button=make('button','calendar-day'+(matches.length?' has-event':'')+(key===selectedDate?' is-selected':''),String(day));
      button.type='button';button.setAttribute('aria-label',formatDate(parseDate(key),{day:'numeric',month:'long',year:'numeric'})+(matches.length?', '+matches.length+' actividades':''));
      button.setAttribute('aria-pressed',String(key===selectedDate));
      button.addEventListener('click',()=>{selectedDate=key;renderGrid();renderSelected();});
      grid.appendChild(button);
    }
  }
  let selectedDate=dateKey(today());
  function renderSelected(){
    const panel=$('calendar-selected'),matches=monthEvents.filter(e=>e.fecha_calendario===selectedDate);
    panel.replaceChildren();
    if(!matches.length){
      const empty=make('div','calendar-selected-empty');
      empty.appendChild(make('span','calendar-selected-mark','✳'));
      empty.appendChild(make('p','', 'No hay actividades publicadas para esta fecha. Selecciona otro día marcado en el calendario.'));
      panel.appendChild(empty);return;
    }
    const event=matches[0],date=parseDate(event.fecha_calendario);
    const top=make('div','calendar-selected-top');
    top.appendChild(make('span','calendar-selected-date',formatDate(date,{day:'2-digit',month:'long',year:'numeric'})));
    top.appendChild(make('span','calendar-selected-count',matches.length>1?matches.length+' actividades':'Fecha ambiental'));
    panel.appendChild(top);
    if(event.portada_url){const img=make('img','calendar-selected-image');img.src=event.portada_url;img.alt=event.portada_alt||event.titulo;img.loading='lazy';panel.appendChild(img);}
    panel.appendChild(make('h3','calendar-selected-title',event.titulo));
    if(event.descripcion)panel.appendChild(make('p','calendar-selected-description',event.descripcion));
    const link=make('a','calendar-selected-link','Ver detalles de la actividad →');link.href=eventUrl(event);panel.appendChild(link);
    if(matches.length>1){const more=make('p','calendar-selected-more','Hay '+matches.length+' actividades publicadas en esta fecha.');panel.appendChild(more);}
  }
  async function loadMonth(date, options={}){
    month=new Date(date.getFullYear(),date.getMonth(),1);
    const request=++monthRequest;
    $('mes-titulo').textContent='Cargando calendario...';
    try{
      const result=await api.get('/api/public/calendar?month='+monthKey(month),{auth:false});
      if(request!==monthRequest)return;
      monthEvents=(Array.isArray(result.data)?result.data:[]).sort((a,b)=>a.fecha_calendario.localeCompare(b.fecha_calendario)||a.titulo.localeCompare(b.titulo));
      if(!monthEvents.some(e=>e.fecha_calendario===selectedDate))selectedDate=monthKey(month)+'-01';
      renderGrid();renderSelected();
      if(!options.fromCarousel)scrollCarouselToMonth(month.getMonth(),true);
    }catch(error){if(request!==monthRequest)return;$('mes-titulo').textContent='No se pudo cargar el calendario';console.error(error);}
  }
  function createEventCard(event){
    const card=make('article','calendar-event-card');
    if(event.portada_url){const img=make('img','calendar-event-image');img.src=event.portada_url;img.alt=event.portada_alt||event.titulo;img.loading='lazy';img.decoding='async';card.appendChild(img);}
    else{const placeholder=make('div','calendar-event-placeholder',String(parseDate(event.fecha_calendario).getDate()));placeholder.setAttribute('aria-hidden','true');card.appendChild(placeholder);}
    const body=make('div','calendar-event-body');
    body.appendChild(make('time','calendar-event-date',formatDate(parseDate(event.fecha_calendario),{day:'2-digit',month:'long'})));
    body.appendChild(make('h4','calendar-event-title',event.titulo));
    const link=make('a','calendar-event-link','Ver más');link.href=eventUrl(event);link.setAttribute('aria-label','Ver más sobre '+event.titulo);body.appendChild(link);
    card.appendChild(body);return card;
  }
  function renderYearCarousel(){
    const root=$('calendar-month-carousel');root.replaceChildren();
    for(let m=0;m<12;m++){
      const date=new Date(today().getFullYear(),m,1),key=monthKey(date);
      const page=make('section','calendar-month-slide');page.dataset.month=String(m);page.setAttribute('aria-label',formatDate(date,{month:'long',year:'numeric'}));
      const events=yearEvents.filter(e=>e.fecha_calendario.slice(0,7)===key);
      const row=make('div','calendar-event-track');
      if(events.length)events.forEach(event=>row.appendChild(createEventCard(event)));
      else row.appendChild(make('p','calendar-no-events','No hay fechas publicadas para este mes.'));
      page.appendChild(row);root.appendChild(page);
    }
    updateCarouselControls();
    scrollCarouselToMonth(month.getMonth(),false);
  }
  function updateCarouselControls(){
    const prev=$('calendar-carousel-prev'),next=$('calendar-carousel-next');
    if(prev)prev.disabled=month.getMonth()===0;
    if(next)next.disabled=month.getMonth()===11;
    $('calendar-carousel-month').textContent=formatDate(month,{month:'long',year:'numeric'})+' · '+yearEvents.filter(e=>e.fecha_calendario.slice(0,7)===monthKey(month)).length+' fechas publicadas';
  }
  function scrollCarouselToMonth(index,smooth=true){
    const root=$('calendar-month-carousel'),slide=root&&root.children[index];
    if(!root||!slide)return;
    carouselSyncing=true;
    root.scrollTo({left:slide.offsetLeft,behavior:smooth?'smooth':'auto'});
    updateCarouselControls();
    window.setTimeout(()=>{carouselSyncing=false;},450);
  }
  function syncMonthFromCarousel(){
    const root=$('calendar-month-carousel');if(!root||carouselSyncing)return;
    const index=Math.max(0,Math.min(11,Math.round(root.scrollLeft/(root.clientWidth||1))));
    if(index===month.getMonth())return;
    carouselSyncing=true;
    const next=new Date(today().getFullYear(),index,1);
    loadMonth(next,{fromCarousel:true});
    updateCarouselControls();
    window.setTimeout(()=>{carouselSyncing=false;},450);
  }
  function initCarousel(){
    const root=$('calendar-month-carousel');
    root.addEventListener('scroll',()=>{if(!carouselSyncing)requestAnimationFrame(syncMonthFromCarousel);},{passive:true});
    $('calendar-carousel-prev').addEventListener('click',()=>{if(month.getMonth()>0)loadMonth(new Date(month.getFullYear(),month.getMonth()-1,1));});
    $('calendar-carousel-next').addEventListener('click',()=>{if(month.getMonth()<11)loadMonth(new Date(month.getFullYear(),month.getMonth()+1,1));});
  }
  $('btn-prev-mes').addEventListener('click',()=>{if(month.getMonth()>0)loadMonth(new Date(month.getFullYear(),month.getMonth()-1,1));});
  $('btn-next-mes').addEventListener('click',()=>{if(month.getMonth()<11)loadMonth(new Date(month.getFullYear(),month.getMonth()+1,1));});
  async function loadYear(){
    const year=today().getFullYear(),all=[];
    for(let m=0;m<12;m++){
      const result=await api.get('/api/public/calendar?month='+year+'-'+pad(m+1),{auth:false});
      (Array.isArray(result.data)?result.data:[]).forEach(event=>all.push(event));
    }
    const seen=new Set();yearEvents=all.filter(event=>{const key=event.slug+'|'+event.fecha_calendario;if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.fecha_calendario.localeCompare(b.fecha_calendario));
    renderYearCarousel();
  }
  function init(){
    const now=today();selectedDate=dateKey(now);
    initCarousel();
    loadFeaturedEvent();
    loadMonth(now);
    loadYear().catch(error=>{console.error('No se pudo cargar el carrusel anual:',error);$('calendar-month-carousel').replaceChildren(make('p','calendar-no-events','No fue posible cargar las fechas del año.'));});
  }
  init();
})();