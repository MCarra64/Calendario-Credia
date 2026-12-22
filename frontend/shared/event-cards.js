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
  const shapes=[
    {value:'rounded',label:'Redondeada'},{value:'capsule',label:'Cápsula'},{value:'oval',label:'Asimétrica'},{value:'editorial',label:'Editorial'},
    {value:'ellipse',label:'Óvalo'},{value:'leaf',label:'Hoja'},{value:'pebble',label:'Piedra de río'},{value:'petal',label:'Pétalo'},{value:'arch',label:'Arco'}
  ];
  const sizes=[{value:'full',label:'Completa'},{value:'7',label:'7/12'},{value:'6',label:'Mitad'},{value:'5',label:'5/12'}];
  const widgetSizes=[...sizes,{value:'4',label:'4/12'},{value:'3',label:'3/12'},{value:'2',label:'2/12'}];
  const widgetColors=[...colors,{value:'dorado',label:'Dorado',hex:'#E8A92B'},{value:'coral',label:'Coral',hex:'#E36E50'},{value:'turquesa',label:'Turquesa',hex:'#239F97'}];
  const widgetStyles=[{value:'duotono',label:'Multicolor'},{value:'solido',label:'Silueta'},{value:'contorno',label:'Contorno'}];
  const motifs=[
    {value:'sun',label:'Sol',color:'dorado',width:'3'},
    {value:'leaves',label:'Hojas',color:'verde',width:'3'},
    {value:'bird',label:'Tucán',color:'coral',width:'4'},
    {value:'butterfly',label:'Mariposa',color:'celeste',width:'3'},
    {value:'flower',label:'Flor',color:'coral',width:'3'},
    {value:'tree',label:'Árbol',color:'verde-oliva',width:'4'},
    {value:'wave',label:'Olas',color:'turquesa',width:'4'},
    {value:'mountain',label:'Montañas',color:'azul',width:'4'},
    {value:'moon',label:'Luna',color:'azul-soft',width:'3'}
  ];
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
    ACCION:{color:'verde-soft',tamano:'full',icono:'none'},
    DECORACION:{color:'dorado',tamano:'3',icono:'none'}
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
  // Ilustraciones originales, construidas con geometrías estáticas.
  // Las piezas comparten tres tintas, sin imágenes externas.
  const motifArt={
    sun:[
      ['main','M60 6v13M60 101v13M6 60h13M101 60h13M22 22l10 10M88 88l10 10M22 98l10-10M88 32l10-10','stroke'],
      ['main','M60 25a35 35 0 1 0 0 70 35 35 0 0 0 0-70Z'],
      ['accent','M43 35c-18 13-21 37-8 51-3-25 8-42 26-59-6 0-13 3-18 8Z']
    ],
    leaves:[
      ['main','M60 105C12 85 10 40 16 13 59 19 82 49 66 86Z'],
      ['accent','M58 105C55 67 77 36 111 21c5 38-10 70-46 76Z'],
      ['detail','M19 22c15 26 35 48 41 81M106 30C84 47 72 76 61 103M34 47l-4 17M46 65l12-7M90 52l4 15M78 72l-9-4','line']
    ],
    bird:[
      ['main','M24 71c-9-8-10-25-4-40C27 12 50 9 64 27c6 8 8 17 6 26 10 12 15 29 9 41-8 15-26 20-42 12l-13 9 5-18C17 89 15 77 24 71Z'],
      ['accent','M61 27c24-13 44-8 55 12-18 5-33 10-46 21 2-11-1-25-9-33Z'],
      ['highlight','M28 36c10-11 23-9 34 0 4 6 4 15 1 23-19 5-31-3-35-23Z'],
      ['accent','M33 73c20-14 40-4 42 11-9 14-27 16-42-11Z'],
      ['detail','M51 38a3.5 3.5 0 1 0 0 .1Z'],
      ['detail','M40 109h31','line']
    ],
    butterfly:[
      ['main','M56 56C40 16 11 10 9 39 6 59 26 70 48 70 14 64 7 91 26 104 41 112 54 95 58 78Z'],
      ['accent','M64 56c16-40 45-46 47-17 3 20-17 31-39 31 34-6 41 21 22 34-15 8-28-9-32-26Z'],
      ['detail','M60 49v41M60 50c-2-13-9-18-16-21M60 50c2-13 9-18 16-21','line'],
      ['highlight','M32 37a7 7 0 1 0 0 .1ZM88 37a7 7 0 1 0 0 .1ZM34 87a5 5 0 1 0 0 .1ZM86 87a5 5 0 1 0 0 .1Z']
    ],
    flower:[
      ['main','M60 40C15 17 48-7 60 24 72-7 105 17 60 40ZM80 60c23-45 47-12 16 0 31 12 7 45-16 0ZM60 80c45 23 12 47 0 16-12 31-45 7 0-16ZM40 60C17 105-7 72 24 60-7 48 17 15 40 60Z'],
      ['accent','M45 45C8 44 29 8 45 45ZM75 45c1-37 37-16 0 0ZM75 75c37 1 16 37 0 0ZM45 75c-1 37-37 16 0 0Z'],
      ['highlight','M60 40a20 20 0 1 0 0 40 20 20 0 0 0 0-40Z'],
      ['detail','M60 53a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z']
    ],
    tree:[
      ['detail','M54 67h12v44H54Z'],
      ['accent','M17 69c-8-19 7-34 23-32-2-16 12-29 27-26 14 2 21 12 20 26 19-1 31 16 24 33-6 15-22 20-38 13-10 11-23 11-33 0-12 5-22-1-23-14Z'],
      ['main','M10 57c-1-16 15-30 30-22C29 12 58 1 69 20 84 3 102 24 93 39c24 1 27 29 7 39-12 6-24-2-28-9-5 20-29 22-39 7C19 78 10 69 10 57Z'],
      ['detail','M60 100V45M60 78l22-20M60 86 36 66','line']
    ],
    wave:[
      ['main','M6 82C20 78 25 65 39 45c15-22 42-25 57-5 5 7 8 15 7 22-15-15-34-17-45 0-10 17-6 30 10 32 16 2 28-9 46-17v22c-16 9-35 13-54 9C36 110 21 101 6 104Z'],
      ['accent','M7 90c15-6 26-3 38 5 13 9 25 10 40 5 12-4 19-7 29-13v13c-20 16-47 19-67 8-15-9-25-10-40-2Z'],
      ['highlight','M55 45c9-11 27-12 37 1-14-5-24-1-30 8Z']
    ],
    mountain:[
      ['accent','M6 103 46 30 78 103Z'],
      ['main','M37 103 79 16 114 103Z'],
      ['highlight','M61 52 79 16 96 55 80 45 74 59Z'],
      ['detail','M8 103h104','line'],
      ['accent','M28 25a12 12 0 1 0 0 24 12 12 0 0 0 0-24Z']
    ],
    moon:[
      ['main','M76 10C36 5 9 33 12 67c3 35 41 57 73 39 12-7 18-15 23-27C72 91 45 65 51 42c4-15 13-25 25-32Z'],
      ['accent','M28 72c4 20 22 31 44 29-27 10-48-3-55-21Z'],
      ['detail','M91 15v22M80 26h22M109 43v12M103 49h12','line']
    ]
  };
  function widgetMotif(value){return motifs.find(m=>m.value===value)||motifs[0];}
  function bounded(value,min,max,fallback){
    const n=Number(value);return value!=null&&value!==''&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  }
  function svgNode(tag,attrs){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,String(value)));
    return node;
  }
  function createMotif(value,giro=0,escala=100){
    const motif=widgetMotif(value);
    const svg=svgNode('svg',{viewBox:'-10 -10 140 140','aria-hidden':'true',focusable:'false',preserveAspectRatio:'xMidYMid meet'});
    svg.setAttribute('class','event-widget-art');
    const rotation=bounded(giro,-180,180,0);
    const scale=bounded(escala,50,100,100)/100;
    const group=svgNode('g',{transform:'translate(60 60) rotate('+rotation+') scale('+scale+') translate(-60 -60)'});
    for(const [paint,d,kind] of motifArt[motif.value]){
      group.appendChild(svgNode('path',{d,class:'widget-paint-'+paint+(kind?' widget-'+kind:'')}));
    }
    svg.appendChild(group);return svg;
  }
  function renderWidget(card){
    const motif=widgetMotif(card.motivo);
    const color=valid(widgetColors,card.color,motif.color);
    const size=valid(widgetSizes,String(card.tamano),motif.width);
    const style=valid(widgetStyles,card.estilo_widget,'duotono');
    const article=make('article',['event-info-card','event-info-card--decoracion','card-color-'+color,'event-card-size-'+(size==='full'?'12':size),'widget-style-'+style].join(' '));
    article.setAttribute('aria-hidden','true');
    article.appendChild(createMotif(motif.value,card.giro,card.escala));
    return article;
  }
  function render(card){
    if(card.tipo==='DECORACION')return renderWidget(card);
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
      const isWidget=card.tipo==='DECORACION';
      const width=Number(valid(isWidget?widgetSizes:sizes,String(card.tamano),isWidget?widgetMotif(card.motivo).width:'full').replace('full','12'));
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
  global.CrediaEventCards={render,arrange,planLayout,createIcon,createMotif,widgetMotif,colors,shapes,sizes,widgetSizes,widgetColors,widgetStyles,motifs,heights,alignments,decorations,icons,defaults};
})(window);
