/* CREDIA — catálogo y renderer único para tarjetas públicas y vista previa. */
(function(global){
  'use strict';
  const colors=[
    {value:'ink',label:'Oscuro',hex:'#151C25'}, {value:'azul',label:'Azul CREDIA',hex:'#0061A4'},
    {value:'azul-soft',label:'Azul suave',hex:'#EAF1FF'}, {value:'celeste-soft',label:'Celeste suave',hex:'#DEF4FF'},
    {value:'celeste',label:'Celeste',hex:'#80D2F2'}, {value:'verde',label:'Verde',hex:'#A2BF39'},
    {value:'verde-oliva',label:'Oliva',hex:'#A2A63C'}, {value:'verde-soft',label:'Verde suave',hex:'#FAFFE4'},
    {value:'gris',label:'Gris',hex:'#F2F2F2'}
  ];
  const shapes=[{value:'rounded',label:'Redondeada'},{value:'capsule',label:'Cápsula'},{value:'oval',label:'Asimétrica'},{value:'editorial',label:'Editorial'}];
  const sizes=[{value:'full',label:'Completa'},{value:'7',label:'7/12'},{value:'6',label:'Mitad'},{value:'5',label:'5/12'}];
  const heights=[{value:'1',label:'Normal'},{value:'2',label:'Doble'},{value:'3',label:'Triple'}];
  const alignments=[{value:'auto',label:'Automática'},{value:'izquierda',label:'Izquierda'},{value:'derecha',label:'Derecha'}];
  const decorations=[{value:'organica',label:'Orgánica'},{value:'minimal',label:'Una forma'},{value:'waves',label:'Óvalos'},{value:'none',label:'Lisa'}];
  const icons=[
    {value:'auto',label:'Según tipo'}, {value:'none',label:'Sin icono'},
    {value:'bulb',label:'Idea'}, {value:'leaf',label:'Hoja'}, {value:'drop',label:'Agua'},
    {value:'tree',label:'Bosque'}, {value:'bird',label:'Ave'}, {value:'sun',label:'Sol'},
    {value:'moon',label:'Luna'}, {value:'info',label:'Información'}, {value:'check',label:'Acción'}, {value:'list',label:'Lista'}
  ];
  const paths={
    bulb:'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z',
    leaf:'M20 3C9 3 3 8 5 15c2 7 15 4 15-12ZM4 21l11-11',
    drop:'M12 2.5C8.5 7 6 10.2 6 13.5a6 6 0 0 0 12 0C18 10.2 15.5 7 12 2.5Z',
    tree:'M12 2 7 9h3l-6 7h16l-6-7h3L12 2ZM12 16v6',
    bird:'M3 16c5 0 5-7 10-7l3-5 2 5 4 2-4 2c-1 5-6 8-11 6L3 16ZM9 19l-1 3',
    sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    moon:'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
    info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5M12 7h.01',
    check:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 12l3 3 5-6',
    list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'
  };
  const defaults={
    TEXTO:{color:'ink',tamano:'full',icono:'bulb'},
    CIFRA:{color:'azul-soft',tamano:'7',icono:'none'},
    DETALLE:{color:'verde',tamano:'5',icono:'leaf'},
    LISTA:{color:'celeste-soft',tamano:'full',icono:'list'},
    IMAGEN:{color:'gris',tamano:'full',icono:'none'},
    ACCION:{color:'verde-soft',tamano:'full',icono:'none'}
  };
  const valid=(options,value,fallback)=>options.some(option=>option.value===value)?value:fallback;
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  function createIcon(key){
    if(!Object.prototype.hasOwnProperty.call(paths,key))return null;
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    for(const [name,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(name,value);
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',paths[key]);svg.appendChild(path);return svg;
  }
  function render(card){
    const color=valid(colors,card.color,'gris');
    const shape=valid(shapes,card.forma,'rounded');
    const size=valid(sizes,String(card.tamano),'full');
    const decoration=valid(decorations,card.decoracion,'organica');
    const type=defaults[card.tipo]?card.tipo:'TEXTO';
    const selectedIcon=valid(icons,card.icono,'auto');
    const iconKey=selectedIcon==='auto'?defaults[type].icono:selectedIcon;
    const article=make('article',['event-info-card','card-color-'+color,'card-shape-'+shape,'card-decor-'+decoration,'event-card-size-'+(size==='full'?'12':size),'event-info-card--'+type.toLowerCase()].join(' '));
    let body=article;
    if(type==='IMAGEN'&&card.media_url){
      article.classList.add('has-image');
      const img=make('img','event-info-card-image');
      img.src=card.media_url;img.alt=card.texto_alternativo||card.titulo||'Imagen de la actividad';img.loading='lazy';
      article.appendChild(img);body=make('div','event-info-card-body');article.appendChild(body);
    }
    const icon=createIcon(iconKey);
    if(icon||card.etiqueta){
      const header=make('div','event-info-card-header');
      if(icon){const badge=make('span','event-info-card-icon');badge.appendChild(icon);header.appendChild(badge);}
      if(card.etiqueta)header.appendChild(make('span','event-info-card-label',card.etiqueta));
      body.appendChild(header);
    }
    if(type==='CIFRA'&&card.valor_destacado)body.appendChild(make('p','event-info-card-value',card.valor_destacado));
    if(card.titulo)body.appendChild(make('h3','event-info-card-title',card.titulo));
    if(card.contenido)body.appendChild(make('p','event-info-card-copy',card.contenido));
    if(type==='LISTA'&&Array.isArray(card.items)&&card.items.length){
      const list=make('ol','event-info-card-list');
      card.items.forEach((item,index)=>{
        const li=make('li','event-info-card-list-item');
        li.appendChild(make('span','event-info-card-list-number',String(item.orden||index+1)));
        li.appendChild(make('span','event-info-card-list-copy',item.contenido||''));list.appendChild(li);
      });body.appendChild(list);
    }
    if(type==='ACCION'&&card.texto_boton)body.appendChild(make('span','event-info-card-action',card.texto_boton));
    return article;
  }
  // Posicionamiento determinista en 12 columnas, sin solapamientos. Una tarjeta
  // alta reserva las celdas inferiores, dejando libres las de su otro lado.
  function planLayout(cards){
    const occupied=[];
    let cursorRow=0;
    const fits=(row,col,w,h)=>{
      for(let r=row;r<row+h;r++)for(let c=col;c<col+w;c++)if(occupied[r]?.[c])return false;
      return true;
    };
    return cards.map(card=>{
      const width=Number(valid(sizes,String(card.tamano),'full').replace('full','12'));
      const height=Number(valid(heights,String(card.alto),'1'));
      const align=valid(alignments,card.alineacion,'auto');
      const columns=align==='izquierda'?[0]:align==='derecha'?[12-width]:Array.from({length:13-width},(_,i)=>i);
      let row=cursorRow,col;
      while(col===undefined){
        col=columns.find(c=>fits(row,c,width,height));
        if(col===undefined)row++;
      }
      for(let r=row;r<row+height;r++){
        if(!occupied[r])occupied[r]=Array(12).fill(false);
        for(let c=col;c<col+width;c++)occupied[r][c]=true;
      }
      cursorRow=row;
      return {row:row+1,column:col+1,width,height};
    });
  }
  function arrange(cards,nodes){
    const positions=planLayout(cards);
    nodes.forEach((node,i)=>{
      const {row,column,width,height}=positions[i];
      node.style.gridColumn=column+' / span '+width;
      node.style.gridRow=row+' / span '+height;
      node.dataset.gridHeight=String(height);
    });
    return nodes;
  }
  global.CrediaEventCards={render,arrange,planLayout,createIcon,colors,shapes,sizes,heights,alignments,decorations,icons,defaults};
})(window);
