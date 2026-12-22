(function () {
  const api = window.CrediaAPI;
  if (!api) return;
  const $ = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  // El calendario sigue el día civil de Honduras, incluso para visitantes de otra zona horaria.
  const localDate = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Tegucigalpa',year:'numeric',month:'2-digit',day:'2-digit'});
  const today = () => {
    const parts=Object.fromEntries(localDate.formatToParts(new Date()).map(({type,value})=>[type,value]));
    return new Date(Number(parts.year),Number(parts.month)-1,Number(parts.day));
  };
  const dateKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseDate = value => { const [y,m,d] = String(value).slice(0,10).split('-').map(Number); return new Date(y,m-1,d); };
  const formatDate = (date, options) => date.toLocaleDateString('es-HN', options);
  const monthKey = date => date.getFullYear() + '-' + pad(date.getMonth()+1);
  const eventUrl = event => 'detalle-actividad.html?' + new URLSearchParams({slug:event.slug,date:event.fecha_calendario,from:event.fecha_calendario.slice(0,7)});
  const make = (tag, cls, text) => { const el=document.createElement(tag); if(cls)el.className=cls; if(text!==undefined)el.textContent=text; return el; };
  let yearEvents = [], activeIndex = 0, pointerStart = null, userNavigatedTimeline = false;

  const todayPhraseIndex=Math.floor(Math.random()*3);
  function setFeaturedKicker(event,start){
    const kicker=document.querySelector('.hero-date-kicker span:last-child');
    if(!kicker)return;
    const isToday=event && event.fecha_calendario===dateKey(start);
    const phrases=event?.categoria==='Actividad CREDIA'
      ? ['Actividad de hoy','Hoy en CREDIA','Fecha de hoy']
      : ['Celebración de hoy','Hoy en el calendario','Fecha de hoy'];
    kicker.textContent=isToday?phrases[todayPhraseIndex]:'Siguiente fecha ambiental';
  }

  function setFeaturedEvent(event,start=today()) {
    setFeaturedKicker(event,start);
    const date=parseDate(event.fecha_calendario);
    $('hero-dia-gigante').textContent=String(date.getDate());
    $('hero-anio').textContent=String(date.getFullYear());
    $('hero-mes').textContent=formatDate(date,{month:'long'});
    $('hero-fecha-completa').textContent=formatDate(date,{day:'2-digit',month:'2-digit',year:'numeric'});
    $('hero-dia-semana').textContent=formatDate(date,{weekday:'long'});
    $('hero-titulo').textContent=event.titulo;
    $('hero-introduccion').textContent=event.descripcion||event.etiqueta||'Conoce esta fecha y descubre las actividades que CREDIA ha preparado.';
    const image=$('hero-imagen');
    if(image){if(event.portada_url){image.src=event.portada_url;image.alt=event.portada_alt||event.titulo;image.hidden=false;}else{image.removeAttribute('src');image.hidden=true;}}
    const cta=$('hero-cta');
    if(cta){cta.href=eventUrl(event);cta.setAttribute('aria-label','Descubrir más sobre '+event.titulo);}
    const hero=$('portada');
    if(hero){hero.classList.remove('hero-content-ready');requestAnimationFrame(()=>hero.classList.add('hero-content-ready'));}
  }

  function setFeaturedFallback(){
    setFeaturedKicker(null,today());
    $('hero-titulo').textContent='Próximamente en CREDIA';
    $('hero-introduccion').textContent='Estamos preparando nuevas fechas y actividades. Explora las próximas publicaciones.';
    $('hero-cta').href='#actividades';
    $('portada')?.classList.add('hero-content-ready');
  }

  function createCard(event,index){
    const card=make('article','activity-slide');
    card.dataset.index=String(index);
    const image=make('div','activity-slide-image');
    if(event.portada_url){
      const img=make('img','');img.loading='lazy';img.decoding='async';img.alt=event.portada_alt||event.titulo;img.src=event.portada_url;image.appendChild(img);
    }else{
      image.classList.add('activity-slide-placeholder');
      image.appendChild(make('span','activity-placeholder-day',String(parseDate(event.fecha_calendario).getDate())));
      image.appendChild(make('span','activity-placeholder-month',formatDate(parseDate(event.fecha_calendario),{month:'long'})));
    }
    card.appendChild(image);
    const shade=make('div','activity-slide-shade');card.appendChild(shade);
    const content=make('div','activity-slide-content');
    content.appendChild(make('span','activity-slide-date',formatDate(parseDate(event.fecha_calendario),{day:'numeric',month:'long',year:'numeric'})));
    content.appendChild(make('h3','activity-slide-title',event.titulo));
    if(event.descripcion)content.appendChild(make('p','activity-slide-description',event.descripcion));
    const link=make('a','activity-slide-link','Ver más');
    link.href=eventUrl(event);link.setAttribute('aria-label','Ver más sobre '+event.titulo);
    content.appendChild(link);card.appendChild(content);
    return card;
  }

  function renderTimeline(){
    const timeline=$('activities-timeline');
    if(!timeline)return;
    timeline.replaceChildren();
    yearEvents.forEach((event,index)=>{
      const date=parseDate(event.fecha_calendario);
      const item=make('button','activities-timeline-item');
      item.type='button';
      item.dataset.index=String(index);
      item.setAttribute('aria-label','Ver '+formatDate(date,{day:'numeric',month:'long',year:'numeric'})+': '+event.titulo);
      const dot=make('span','activities-timeline-dot');
      dot.setAttribute('aria-hidden','true');
      const label=make('span','activities-timeline-label',formatDate(date,{day:'numeric',month:'short'}).replace('.',''));
      item.append(dot,label);
      item.addEventListener('click',()=>goTo(index));
      timeline.appendChild(item);
    });
  }

  function positionCards(){
    const stage=$('activities-stage');
    const cards=[...stage.querySelectorAll('.activity-slide')];
    const total=cards.length;
    cards.forEach((card,index)=>{
      let offset=index-activeIndex;
      if(offset>total/2)offset-=total;
      if(offset< -total/2)offset+=total;
      const mobile=window.matchMedia('(max-width:700px)').matches;
      const visible=mobile?offset===0:Math.abs(offset)<=2;
      card.dataset.position=String(offset);
      card.style.display=visible?'flex':'none';
      card.setAttribute('aria-hidden',String(!visible));
      card.inert=!visible;
      const image=card.querySelector('img');
      if(image){
        // En móvil precargar también las tarjetas vecinas para que el swipe
        // no espere una descarga justo después de cambiar de fecha.
        const preloadAdjacent=mobile&&Math.abs(offset)<=1;
        image.loading=(Math.abs(offset)===0||preloadAdjacent)?'eager':'lazy';
        if(!visible&&!(mobile&&preloadAdjacent))image.removeAttribute('src');
        else if(!image.getAttribute('src')){
          const event=yearEvents[index];
          if(event&&event.portada_url)image.src=event.portada_url;
        }
      }
    });
    const timeline=$('activities-timeline');
    if(timeline){
      timeline.querySelectorAll('.activities-timeline-item').forEach((item,index)=>{
        const active=index===activeIndex;
        item.classList.toggle('is-active',active);
        if(active)item.setAttribute('aria-current','step');
        else item.removeAttribute('aria-current');
      });
      const activeItem=timeline.querySelector('.activities-timeline-item.is-active');
      // Desplazar solo el contenedor horizontal, nunca toda la página.
      if(activeItem && userNavigatedTimeline && timeline.scrollWidth>timeline.clientWidth){
        const bounds=timeline.getBoundingClientRect(), itemBounds=activeItem.getBoundingClientRect();
        const left=timeline.scrollLeft+itemBounds.left-bounds.left-(timeline.clientWidth-itemBounds.width)/2;
        const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        timeline.scrollTo({left,behavior:reduceMotion?'instant':'smooth'});
      }
    }
    const prev=$('activities-prev'),next=$('activities-next');
    const prevMobile=$('activities-prev-mobile'),nextMobile=$('activities-next-mobile');
    if(prev)prev.disabled=total<2;
    if(next)next.disabled=total<2;
    if(prevMobile)prevMobile.disabled=total<2;
    if(nextMobile)nextMobile.disabled=total<2;
    $('activities-counter').textContent=total?String(activeIndex+1).padStart(2,'0')+' / '+String(total).padStart(2,'0'):'0 / 0';
  }

  function goTo(index){
    const total=yearEvents.length;if(!total)return;
    userNavigatedTimeline = true;
    activeIndex=(index+total)%total;
    positionCards();
  }

  function renderCarousel(selectedKey=null){
    const stage=$('activities-stage');stage.replaceChildren();
    if(!yearEvents.length){
      stage.appendChild(make('p','activities-empty','Todavía no hay fechas ambientales publicadas. Vuelve pronto para descubrir nuevas actividades.'));
      $('activities-counter').textContent='0 / 0';return;
    }
    yearEvents.forEach((event,index)=>stage.appendChild(createCard(event,index)));
    renderTimeline();
    const selected=selectedKey===null?-1:yearEvents.findIndex(event=>event.slug+'|'+event.fecha_calendario===selectedKey);
    const upcoming=yearEvents.findIndex(event=>event.fecha_calendario>=dateKey(today()));
    activeIndex=selected>=0?selected:upcoming>=0?upcoming:0;
    positionCards();
  }

  function prepareEvents(results,start){
    const all=results.flatMap(result=>Array.isArray(result?.data)?result.data:[]);
    const seen=new Set();
    return all.filter(event=>{
      const key=event.slug+'|'+event.fecha_calendario;
      if(seen.has(key))return false;
      seen.add(key);
      return event.fecha_calendario>=dateKey(start);
    }).sort((a,b)=>a.fecha_calendario.localeCompare(b.fecha_calendario)||a.titulo.localeCompare(b.titulo));
  }

  async function loadYear(){
    const start=today();
    const months=Array.from({length:12},(_,i)=>monthKey(new Date(start.getFullYear(),start.getMonth()+i,1)));
    const requestMonth=month=>api.get('/api/public/calendar?month='+month,{auth:false})
      .catch(error=>{console.warn('No se pudo cargar el mes '+month,error);return {data:[]};});

    // Mostrar el primer mes tan pronto responde; los otros meses continúan
    // cargándose en paralelo sin bloquear la primera representación.
    const firstResult=await requestMonth(months[0]);
    yearEvents=prepareEvents([firstResult],start);
    renderCarousel();
    if(yearEvents.length)setFeaturedEvent(yearEvents.find(event=>event.fecha_calendario===dateKey(start))||yearEvents[0],start);
    else setFeaturedFallback();

    const remaining=await Promise.all(months.slice(1).map(requestMonth));
    const selected=userNavigatedTimeline?yearEvents[activeIndex]:null;
    const selectedKey=selected?selected.slug+'|'+selected.fecha_calendario:null;
    yearEvents=prepareEvents([firstResult,...remaining],start);
    renderCarousel(selectedKey);
    if(yearEvents.length)setFeaturedEvent(yearEvents.find(event=>event.fecha_calendario===dateKey(start))||yearEvents[0],start);
    else setFeaturedFallback();
  }

  function initTimelineDrag(){
    const timeline=$('activities-timeline');
    if(!timeline)return;
    let drag=null, suppressClick=false;
    timeline.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='mouse'||event.button!==0||!event.target.closest('.activities-timeline-item')||timeline.scrollWidth<=timeline.clientWidth)return;
      suppressClick=false;
      drag={id:event.pointerId,x:event.clientX,left:timeline.scrollLeft,moved:false};
    });
    timeline.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      if(!event.buttons){drag=null;return;}
      const dx=event.clientX-drag.x;
      if(!drag.moved&&Math.abs(dx)<6)return;
      if(!drag.moved){
        drag.moved=true;
        timeline.setPointerCapture(event.pointerId);
        timeline.classList.add('is-dragging');
      }
      timeline.scrollLeft=drag.left-dx;
      event.preventDefault();
    });
    const stopDrag=event=>{
      if(!drag||drag.id!==event.pointerId)return;
      suppressClick=drag.moved;
      drag=null;
      timeline.classList.remove('is-dragging');
      if(timeline.hasPointerCapture(event.pointerId))timeline.releasePointerCapture(event.pointerId);
    };
    timeline.addEventListener('pointerup',stopDrag);
    timeline.addEventListener('pointercancel',stopDrag);
    timeline.addEventListener('lostpointercapture',stopDrag);
    timeline.addEventListener('click',event=>{
      if(!suppressClick||event.detail===0)return;
      suppressClick=false;
      event.preventDefault();
      event.stopPropagation();
    },true);
  }

  function initCarousel(){
    initTimelineDrag();
    $('activities-prev').addEventListener('click',()=>goTo(activeIndex-1));
    $('activities-next').addEventListener('click',()=>goTo(activeIndex+1));
    $('activities-prev-mobile').addEventListener('click',()=>goTo(activeIndex-1));
    $('activities-next-mobile').addEventListener('click',()=>goTo(activeIndex+1));
    const carousel=$('activities-carousel');
    carousel.addEventListener('keydown',event=>{
      if(event.key==='ArrowLeft'){event.preventDefault();goTo(activeIndex-1);}
      if(event.key==='ArrowRight'){event.preventDefault();goTo(activeIndex+1);}
    });
    carousel.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.pointerType==='mouse'||event.target.closest('a,button'))return;
      pointerStart={x:event.clientX,y:event.clientY,pointerId:event.pointerId};
    },{passive:true});
    carousel.addEventListener('pointerup',event=>{
      if(!pointerStart||pointerStart.pointerId!==event.pointerId)return;
      const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;
      if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25)goTo(activeIndex+(dx<0?1:-1));
      pointerStart=null;
    },{passive:true});
    carousel.addEventListener('pointercancel',()=>{pointerStart=null;},{passive:true});
  }

  function initScrollReveal(){
    const targets=document.querySelectorAll(
      '#actividades .activities-heading, #actividades .activities-timeline, #actividades .activities-carousel, #actividades .activities-hint, body > footer'
    );
    if(!targets.length)return;
    const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduceMotion || !('IntersectionObserver' in window)){
      targets.forEach(el=>el.classList.add('scroll-reveal-visible'));
      return;
    }
    const observer=new IntersectionObserver((entries,instance)=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entry.target.classList.add('scroll-reveal-visible');
        instance.unobserve(entry.target);
      });
    },{root:null,rootMargin:'0px 0px -8% 0px',threshold:0.12});
    targets.forEach((el,index)=>{
      el.classList.add('scroll-reveal');
      el.style.setProperty('--reveal-order',String(index));
      observer.observe(el);
    });
  }

  function init(){
    initScrollReveal();
    initCarousel();
    $('portada')?.classList.add('hero-content-ready');
    loadYear().catch(error=>{
      console.error('No se pudo cargar el carrusel de actividades:',error);
      const stage=$('activities-stage');stage.replaceChildren(make('p','activities-empty','No fue posible cargar las actividades. Inténtalo de nuevo más tarde.'));
    });
  }
  init();
})();