(function(){
 const api=window.CrediaAPI;
 const grid=document.getElementById('calendario-grid');
 if(!api||!grid)return;
 const $=id=>document.getElementById(id);
 const params=new URLSearchParams(location.search);
 const now=new Date();
 let month=new Date(now.getFullYear(),now.getMonth(),1);
 let selected=params.get('date')||iso(now);
 if(/^\d{4}-\d{2}$/.test(params.get('month')||'')){const p=params.get('month').split('-').map(Number);month=new Date(p[0],p[1]-1,1);}
 else if(/^\d{4}-\d{2}-\d{2}$/.test(selected)){const p=selected.split('-').map(Number);month=new Date(p[0],p[1]-1,1);}
 let events=[];
 function pad(n){return String(n).padStart(2,'0');}
 function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
 function fmt(s,opt){const p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2]).toLocaleDateString('es-HN',opt||{day:'numeric',month:'long',year:'numeric'});}
 function make(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
 function linkFor(e,date){return '../credia_d_a_mundial_de_la_biodiversidad/code.html?'+new URLSearchParams({slug:e.slug,date,from:iso(month).slice(0,7)});}
 function renderGrid(){
  $('mes-titulo').textContent=month.toLocaleDateString('es-HN',{month:'long',year:'numeric'});
  const subtitle=$('mes-titulo').nextElementSibling;if(subtitle)subtitle.textContent=events.length+' actividades publicadas';
  grid.replaceChildren();
  const offset=(new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
  const total=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++)grid.appendChild(make('span','h-10'));
  for(let d=1;d<=total;d++){
   const date=month.getFullYear()+'-'+pad(month.getMonth()+1)+'-'+pad(d);
   const count=events.filter(e=>e.fecha_calendario===date).length;
   const b=make('button','cal-day h-10 w-10 mx-auto rounded-full flex items-center justify-center text-body-md font-body '+(count?'bg-verde-soft text-light-on-surface':'text-light-on-surface hover:bg-light-surface')+(date===selected?' bg-light-primary text-light-on-primary':''),String(d));
   b.type='button';b.setAttribute('aria-pressed',date===selected?'true':'false');
   if(count)b.classList.add('has-events');
   b.addEventListener('click',()=>{selected=date;renderGrid();renderSelected();history.replaceState(null,'','?month='+iso(month).slice(0,7)+'&date='+selected);});
   grid.appendChild(b);
  }
 }
 function renderSelected(){
  const matches=events.filter(e=>e.fecha_calendario===selected);
  $('card-fecha').textContent=fmt(selected);
  const first=matches[0];
  const title=$('seleccion-titulo'),desc=$('card-desc'),img=$('card-img');
  const view=document.querySelector('#card-action a[href], article[data-component-id="card-action"] a[href]');
  if(first){
   title.textContent=first.titulo;desc.textContent=first.descripcion||first.etiqueta||first.categoria||'Actividad programada por CREDIA.';
   if(first.portada_url){img.src=first.portada_url;img.alt=first.titulo||'Imagen de actividad';img.hidden=false;}else img.hidden=true;
   if(view){view.href=linkFor(first,selected);view.hidden=false;}
  }else{
   title.textContent='Sin actividades para esta fecha';desc.textContent='Selecciona otra fecha o consulta los próximos eventos publicados.';
   img.hidden=true;if(view)view.hidden=true;
  }
  const upcoming=document.querySelectorAll('[data-component-id^="card-proxima-"]');
  const next=events.filter(e=>e.fecha_calendario>=selected).slice(0,upcoming.length);
  upcoming.forEach((card,i)=>{
   const e=next[i];card.hidden=!e;if(!e)return;
   card.href=linkFor(e,e.fecha_calendario);
   const texts=card.querySelectorAll('span,h3,p');if(texts[0])texts[0].textContent=fmt(e.fecha_calendario,{day:'2-digit',month:'short'}).toUpperCase();if(texts[1])texts[1].textContent=e.titulo;if(texts[2])texts[2].textContent=e.categoria||'Actividad';
   const image=card.querySelector('img');if(image){image.hidden=!e.portada_url;if(e.portada_url){image.src=e.portada_url;image.alt=e.titulo;}}
  });
  const add=$('btn-agregar-evento');if(add)add.hidden=true;
 }
 async function load(){
  $('mes-titulo').textContent='Cargando calendario...';
  try{const result=await api.get('/api/public/calendar?month='+iso(month).slice(0,7),{auth:false});events=result.data||[];
   if(selected.slice(0,7)!==iso(month).slice(0,7))selected=iso(month);
   renderGrid();renderSelected();
  }catch(err){$('mes-titulo').textContent='No se pudo cargar el calendario';titleError(err.message);}
 }
 function titleError(message){const d=make('p','text-sm text-red-700',message);grid.parentElement.appendChild(d);}
 $('btn-prev-mes').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);selected=iso(month);load();});
 $('btn-next-mes').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);selected=iso(month);load();});
 load();
})();