-- =============================================================================
-- DATOS DE DEMOSTRACION - CREDIA CALENDARIO
-- Ejecutar DESPUES de crear las tablas y crear al menos un usuario administrador.
-- Es seguro ejecutarlo mas de una vez: actualiza los registros por slug/orden.
-- No inserta especies, lecturas breves ni contenido educativo.
-- =============================================================================

USE credia_calendario;
START TRANSACTION;

-- 1) Fechas y actividades de ejemplo (todas recurrentes cada año).
INSERT INTO eventos
  (categoria_id, estado_id, titulo, etiqueta, descripcion, ubicacion, slug,
   portada_alt, tema_portada, estilo_portada, creado_por, publicado_en)
SELECT
  c.categoria_id, ep.estado_id, d.titulo, d.etiqueta, d.descripcion,
  d.ubicacion, d.slug, d.portada_alt, d.tema_portada, 'fullbleed',
  u.usuario_id, NOW()
FROM (
  SELECT 'ACTIVIDAD_CREDIA' codigo_categoria, 'Jornada de restauración de microcuencas' titulo,
    'Actividad CREDIA' etiqueta,
    'Una jornada comunitaria dedicada a recuperar espacios naturales alrededor de las microcuencas. Conoce el propósito de la actividad, los puntos de encuentro y cómo participar.' descripcion,
    'La Ceiba, Atlántida' ubicacion, 'demo-restauracion-microcuencas' slug,
    'Jornada comunitaria de restauración de microcuencas' portada_alt, 'verde' tema_portada
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Internacional de la Energía Limpia','Efeméride mundial',
    'Una fecha para conocer iniciativas que promueven el aprovechamiento responsable de la energía y soluciones con menor impacto ambiental. CREDIA comparte esta fecha como parte de su calendario ambiental.',
    'Honduras','demo-energia-limpia','Instalaciones de energía limpia','azul'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Mundial de los Humedales','Efeméride mundial',
    'Los humedales ayudan a regular el agua, amortiguar inundaciones y sostener numerosos procesos naturales. Esta fecha invita a reconocer su valor y apoyar su conservación.',
    'Honduras','demo-humedales','Paisaje de humedal tropical','celeste'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Internacional de los Bosques','Efeméride mundial',
    'Los bosques son esenciales para el equilibrio de los ecosistemas, la protección del suelo y el bienestar de las comunidades. Una oportunidad para destacar acciones locales de conservación.',
    'Atlántida, Honduras','demo-bosques','Bosque tropical de Honduras','verde'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Mundial del Agua','Efeméride mundial',
    'El agua conecta los ecosistemas y las comunidades. Esta fecha pone en valor el cuidado de las fuentes, las cuencas y el uso responsable de este recurso compartido.',
    'Honduras','demo-agua','Río de aguas claras en bosque tropical','celeste'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Internacional de la Madre Tierra','Efeméride mundial',
    'Una fecha para reconocer nuestra relación con el planeta y promover decisiones cotidianas que reduzcan impactos y fortalezcan el cuidado de nuestro entorno.',
    'Honduras','demo-madre-tierra','Paisaje natural de Honduras','verde-oliva'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Mundial del Medio Ambiente','Efeméride mundial',
    'Una jornada global que impulsa la participación y las acciones concretas en favor del ambiente. Conoce actividades, iniciativas y formas de involucrarte desde tu comunidad.',
    'La Ceiba, Atlántida','demo-medio-ambiente','Bosque tropical y paisaje natural','verde'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Mundial de los Océanos','Efeméride mundial',
    'Los océanos influyen en el clima, sostienen la biodiversidad marina y conectan a las comunidades costeras. Esta fecha destaca la importancia de reducir la contaminación y proteger las costas.',
    'Costa Caribe de Honduras','demo-oceanos','Mar Caribe y costa hondureña','azul'
  UNION ALL SELECT 'EFEMERIDE_MUNDIAL','Día Internacional de la Preservación de la Capa de Ozono','Efeméride mundial',
    'Esta fecha recuerda la importancia de proteger la capa de ozono mediante acuerdos, buenas prácticas y decisiones responsables en el uso de sustancias que pueden afectarla.',
    'Honduras','demo-capa-ozono','Cielo azul sobre paisaje natural','celeste'
) AS d
INNER JOIN categorias_evento c ON c.codigo = d.codigo_categoria
INNER JOIN estados_publicacion ep ON ep.codigo = 'PUBLICADO'
CROSS JOIN (SELECT usuario_id FROM usuarios ORDER BY usuario_id LIMIT 1) u
ON DUPLICATE KEY UPDATE
  categoria_id = VALUES(categoria_id),
  estado_id = VALUES(estado_id),
  titulo = VALUES(titulo),
  etiqueta = VALUES(etiqueta),
  descripcion = VALUES(descripcion),
  ubicacion = VALUES(ubicacion),
  portada_alt = VALUES(portada_alt),
  tema_portada = VALUES(tema_portada),
  actualizado_por = NULL,
  publicado_en = COALESCE(eventos.publicado_en, NOW());

-- 2) Fechas anuales. El calendario calculara la siguiente ocurrencia.
INSERT INTO evento_fechas
  (evento_id, tipo_recurrencia, fecha_unica, mes, dia, anio_inicio, anio_fin)
SELECT e.evento_id, 'ANUAL', NULL, d.mes, d.dia, NULL, NULL
FROM (
  SELECT 'demo-restauracion-microcuencas' slug, 12 mes, 22 dia
  UNION ALL SELECT 'demo-energia-limpia',1,26
  UNION ALL SELECT 'demo-humedales',2,2
  UNION ALL SELECT 'demo-bosques',3,21
  UNION ALL SELECT 'demo-agua',3,22
  UNION ALL SELECT 'demo-madre-tierra',4,22
  UNION ALL SELECT 'demo-medio-ambiente',6,5
  UNION ALL SELECT 'demo-oceanos',6,8
  UNION ALL SELECT 'demo-capa-ozono',9,16
) d
INNER JOIN eventos e ON e.slug = d.slug
ON DUPLICATE KEY UPDATE
  tipo_recurrencia = VALUES(tipo_recurrencia),
  fecha_unica = NULL,
  mes = VALUES(mes),
  dia = VALUES(dia),
  anio_inicio = NULL,
  anio_fin = NULL;

-- 3) Tarjetas dinamicas: texto, cifra, lista y accion para cada fecha.
INSERT INTO tarjetas_evento
  (evento_id, tipo_tarjeta_id, titulo, contenido, valor_destacado,
   texto_boton, orden, forma, tamano, color, activo)
SELECT e.evento_id, tt.tipo_tarjeta_id, d.titulo, d.contenido, d.valor_destacado,
       d.texto_boton, d.orden, d.forma, d.tamano, d.color, TRUE
FROM (
  SELECT 'demo-restauracion-microcuencas' slug,'TEXTO' tipo,'Sobre la jornada' titulo,
    'Una actividad participativa para sumar esfuerzos por el entorno natural de La Ceiba.' contenido,
    NULL valor_destacado,NULL texto_boton,1 orden,'rounded' forma,'full' tamano,'verde-soft' color
  UNION ALL SELECT 'demo-restauracion-microcuencas','CIFRA','Fecha de encuentro',NULL,'22 DIC',NULL,2,'capsule','6','celeste-soft'
  UNION ALL SELECT 'demo-restauracion-microcuencas','LISTA','¿Cómo participar?',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-restauracion-microcuencas','ACCION','Súmate a la actividad','Consulta el calendario para conocer futuras jornadas.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-energia-limpia','TEXTO','Una transición responsable','Conocer alternativas energéticas permite tomar decisiones con una mirada de largo plazo.',NULL,NULL,1,'rounded','full','celeste-soft'
  UNION ALL SELECT 'demo-energia-limpia','CIFRA','Día de la fecha',NULL,'26 ENE',NULL,2,'capsule','6','verde-soft'
  UNION ALL SELECT 'demo-energia-limpia','LISTA','Ideas para la fecha',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-energia-limpia','ACCION','Conoce más','Explora otras fechas ambientales publicadas por CREDIA.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-humedales','TEXTO','El valor de los humedales','Estos ecosistemas almacenan agua, ayudan a reducir impactos de inundaciones y brindan espacios esenciales para la vida.',NULL,NULL,1,'rounded','full','celeste-soft'
  UNION ALL SELECT 'demo-humedales','CIFRA','Día de la fecha',NULL,'02 FEB',NULL,2,'capsule','6','celeste'
  UNION ALL SELECT 'demo-humedales','LISTA','Acciones que suman',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-humedales','ACCION','Explora el calendario','Encuentra más fechas y actividades ambientales.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-bosques','TEXTO','Bosques que nos conectan','Los bosques contribuyen a la regulación del clima, la protección de las fuentes de agua y el bienestar de las comunidades.',NULL,NULL,1,'rounded','full','verde-soft'
  UNION ALL SELECT 'demo-bosques','CIFRA','Día de la fecha',NULL,'21 MAR',NULL,2,'capsule','6','verde'
  UNION ALL SELECT 'demo-bosques','LISTA','Formas de apoyar',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-bosques','ACCION','Descubre otras fechas','Consulta las próximas publicaciones del calendario.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-agua','TEXTO','Cuidar el agua es cuidar la vida','La protección de ríos y cuencas requiere participación, hábitos responsables y atención a nuestro entorno.',NULL,NULL,1,'rounded','full','celeste-soft'
  UNION ALL SELECT 'demo-agua','CIFRA','Día de la fecha',NULL,'22 MAR',NULL,2,'capsule','6','celeste'
  UNION ALL SELECT 'demo-agua','LISTA','Pequeñas acciones',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-agua','ACCION','Visita el calendario','Conoce otras fechas ambientales y actividades.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-madre-tierra','TEXTO','Un compromiso compartido','Cada comunidad puede contribuir al cuidado del planeta mediante decisiones informadas y acciones cotidianas.',NULL,NULL,1,'rounded','full','verde-soft'
  UNION ALL SELECT 'demo-madre-tierra','CIFRA','Día de la fecha',NULL,'22 ABR',NULL,2,'capsule','6','verde'
  UNION ALL SELECT 'demo-madre-tierra','LISTA','Acciones cotidianas',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-madre-tierra','ACCION','Descubre más fechas','Revisa el calendario ambiental de CREDIA.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-medio-ambiente','TEXTO','Acción por nuestro entorno','Una fecha para compartir iniciativas, fortalecer alianzas y convertir la preocupación ambiental en acciones concretas.',NULL,NULL,1,'rounded','full','verde-soft'
  UNION ALL SELECT 'demo-medio-ambiente','CIFRA','Día de la fecha',NULL,'05 JUN',NULL,2,'capsule','6','verde'
  UNION ALL SELECT 'demo-medio-ambiente','LISTA','Participa desde tu comunidad',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-medio-ambiente','ACCION','Conoce las actividades','Consulta las actividades publicadas por CREDIA.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-oceanos','TEXTO','Un océano saludable importa','La salud de los océanos está vinculada al bienestar de las comunidades costeras y al equilibrio de los ecosistemas.',NULL,NULL,1,'rounded','full','celeste-soft'
  UNION ALL SELECT 'demo-oceanos','CIFRA','Día de la fecha',NULL,'08 JUN',NULL,2,'capsule','6','celeste'
  UNION ALL SELECT 'demo-oceanos','LISTA','Cuida nuestras costas',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-oceanos','ACCION','Explora más fechas','Encuentra otras fechas del calendario ambiental.','', 'Ver calendario',4,'rounded','full','azul'
  UNION ALL SELECT 'demo-capa-ozono','TEXTO','Proteger la capa de ozono','La cooperación internacional y las buenas prácticas ayudan a proteger este componente esencial de la atmósfera.',NULL,NULL,1,'rounded','full','celeste-soft'
  UNION ALL SELECT 'demo-capa-ozono','CIFRA','Día de la fecha',NULL,'16 SEP',NULL,2,'capsule','6','celeste'
  UNION ALL SELECT 'demo-capa-ozono','LISTA','Compromisos importantes',NULL,NULL,NULL,3,'rounded','full','gris'
  UNION ALL SELECT 'demo-capa-ozono','ACCION','Vuelve al calendario','Consulta las fechas ambientales de CREDIA.','', 'Ver calendario',4,'rounded','full','azul'
) d
INNER JOIN eventos e ON e.slug = d.slug
INNER JOIN tipos_tarjeta tt ON tt.codigo = d.tipo
ON DUPLICATE KEY UPDATE
  tipo_tarjeta_id = VALUES(tipo_tarjeta_id),
  titulo = VALUES(titulo),
  contenido = VALUES(contenido),
  valor_destacado = VALUES(valor_destacado),
  texto_boton = VALUES(texto_boton),
  forma = VALUES(forma),
  tamano = VALUES(tamano),
  color = VALUES(color),
  activo = TRUE;

-- 4) Elementos de las tarjetas tipo LISTA (orden 3).
INSERT INTO tarjeta_lista_items (tarjeta_id, orden, contenido)
SELECT te.tarjeta_id, d.orden, d.contenido
FROM (
  SELECT 'demo-restauracion-microcuencas' slug,1 orden,'Participa en jornadas comunitarias.' contenido
  UNION ALL SELECT 'demo-restauracion-microcuencas',2,'Sigue las indicaciones del equipo organizador.'
  UNION ALL SELECT 'demo-energia-limpia',1,'Infórmate sobre el consumo eficiente.'
  UNION ALL SELECT 'demo-energia-limpia',2,'Apoya soluciones energéticas sostenibles.'
  UNION ALL SELECT 'demo-humedales',1,'Evita arrojar residuos en ríos y lagunas.'
  UNION ALL SELECT 'demo-humedales',2,'Respeta las áreas naturales y sus accesos.'
  UNION ALL SELECT 'demo-bosques',1,'Reduce residuos y evita dejar basura.'
  UNION ALL SELECT 'demo-bosques',2,'Apoya iniciativas locales de restauración.'
  UNION ALL SELECT 'demo-agua',1,'Evita contaminar quebradas y ríos.'
  UNION ALL SELECT 'demo-agua',2,'Usa el agua de forma responsable.'
  UNION ALL SELECT 'demo-madre-tierra',1,'Reduce, reutiliza y separa residuos.'
  UNION ALL SELECT 'demo-madre-tierra',2,'Participa en acciones comunitarias.'
  UNION ALL SELECT 'demo-medio-ambiente',1,'Comparte iniciativas ambientales locales.'
  UNION ALL SELECT 'demo-medio-ambiente',2,'Súmate a actividades de tu comunidad.'
  UNION ALL SELECT 'demo-oceanos',1,'Reduce plásticos de un solo uso.'
  UNION ALL SELECT 'demo-oceanos',2,'No abandones residuos en playas.'
  UNION ALL SELECT 'demo-capa-ozono',1,'Prefiere productos y servicios responsables.'
  UNION ALL SELECT 'demo-capa-ozono',2,'Promueve buenas prácticas de consumo.'
) d
INNER JOIN eventos e ON e.slug = d.slug
INNER JOIN tarjetas_evento te ON te.evento_id = e.evento_id AND te.orden = 3
ON DUPLICATE KEY UPDATE contenido = VALUES(contenido);

COMMIT;

-- Resumen: 9 fechas recurrentes y 36 tarjetas dinamicas.
SELECT e.titulo, ef.mes, ef.dia, COUNT(te.tarjeta_id) AS tarjetas
FROM eventos e
INNER JOIN evento_fechas ef ON ef.evento_id = e.evento_id
LEFT JOIN tarjetas_evento te ON te.evento_id = e.evento_id AND te.activo = TRUE
WHERE e.slug LIKE 'demo-%'
GROUP BY e.evento_id, e.titulo, ef.mes, ef.dia
ORDER BY ef.mes, ef.dia;
