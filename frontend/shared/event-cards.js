/* CREDIA Design System — renderer único para tarjetas de detalle.
   La página pública y la vista previa llaman a esta misma función. */
(function(global){
  'use strict';
  const colors=['ink','azul','celeste-soft','celeste','verde','verde-soft','gris'];
  const shapes=['rounded','capsule','oval','editorial'];
  const sizes={full:'12','7':'7','6':'6','5':'5'};
  const make=(tag,className,text)=>{
    const node=document.createElement(tag);
    if(className) node.className=className;
    if(text!==undefined) node.textContent=text;
    return node;
  };
  function render(card){
    const color=colors.includes(card.color)?card.color:'gris';
    const shape=shapes.includes(card.forma)?card.forma:'rounded';
    const size=sizes[String(card.tamano)]||'12';
    const article=make('article',[
      'event-info-card',
      'card-color-'+color,
      'card-shape-'+shape,
      'event-card-size-'+size,
      'event-info-card--'+String(card.tipo||'texto').toLowerCase(),
      'overflow-hidden'
    ].join(' '));
    if(card.tipo==='IMAGEN'&&card.media_url){
      const img=make('img','event-info-card-image');
      img.src=card.media_url;
      img.alt=card.texto_alternativo||card.titulo||'Imagen de la actividad';
      img.loading='lazy';
      article.appendChild(img);
    }
    if(card.tipo==='CIFRA'&&card.valor_destacado){
      article.appendChild(make('p','event-info-card-value',card.valor_destacado));
    }
    article.appendChild(make('h3','event-info-card-title',card.titulo||''));
    if(card.contenido){
      article.appendChild(make('p','event-info-card-copy',card.contenido));
    }
    if(card.tipo==='LISTA'&&Array.isArray(card.items)&&card.items.length){
      const list=make('ol','event-info-card-list');
      card.items.forEach((item,index)=>{
        const li=make('li','event-info-card-list-item');
        li.appendChild(make('span','event-info-card-list-number',String(item.orden||index+1)));
        li.appendChild(make('span','event-info-card-list-copy',item.contenido||''));
        list.appendChild(li);
      });
      article.appendChild(list);
    }
    if(card.tipo==='ACCION'&&card.texto_boton){
      article.appendChild(make('span','event-info-card-action',card.texto_boton));
    }
    return article;
  }
  global.CrediaEventCards={render};
})(window);
