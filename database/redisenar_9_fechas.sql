-- CREDIA | Rediseño de nueve eventos existentes | MySQL 8 / Workbench
-- Selecciona la base del calendario y abre una conexión sin transacciones pendientes.
-- Requiere el esquema con widgets. Ejecuta el archivo completo con parada ante errores.
-- 1. Deja la lista vacía para consultar candidatos. No modifica datos persistentes.
-- 2. Copia los nueve evento_id deseados entre las comillas, separados por comas.
--    Ejecuta otra vez y revisa los diseños y textos propuestos.
-- 3. Con una copia de seguridad y tras revisar, cambia @aplicar a 1 y ejecuta de nuevo.
-- Si falla antes del COMMIT, ejecuta ROLLBACK en la misma conexión.
-- Evita ediciones simultáneas. Los cambios en eventos publicados serán visibles al confirmar.
SET NAMES utf8mb4;
SET @ids = '';
SET @aplicar = 0;
SET @ids = REPLACE(@ids,' ','');
SET @ok = 0;
SET @seguro_anterior = @@SESSION.sql_safe_updates;

SELECT DATABASE() AS base_actual, e.evento_id,e.titulo,e.slug,ep.codigo AS estado,
 (SELECT GROUP_CONCAT(IF(f.tipo_recurrencia='ANUAL',CONCAT(f.dia,'/',f.mes,' anual'),DATE_FORMAT(f.fecha_unica,'%d/%m/%Y')) ORDER BY f.evento_fecha_id SEPARATOR ', ')
  FROM evento_fechas f WHERE f.evento_id=e.evento_id) AS fechas
FROM eventos e JOIN estados_publicacion ep ON ep.estado_id=e.estado_id
WHERE ep.codigo IN ('PUBLICADO','BORRADOR') ORDER BY e.evento_id;

DROP TEMPORARY TABLE IF EXISTS cr9_temas,cr9_eventos,cr9_plan,cr9_nuevas;
CREATE TEMPORARY TABLE cr9_temas (
 n INT PRIMARY KEY, motivo VARCHAR(24), tinta VARCHAR(20), fondo VARCHAR(20),
 contraste VARCHAR(20), forma VARCHAR(20), icono VARCHAR(20), giro INT,
 titulo VARCHAR(100), texto VARCHAR(500)
) DEFAULT CHARSET=utf8mb4;
INSERT INTO cr9_temas VALUES
(1,'wave','turquesa','celeste-soft','azul','pebble','drop',0,
 'Sigue el camino del agua','Desde una ventana, identifica por dónde corre el agua cuando llueve. Dibuja su recorrido hasta el primer jardín, canal o quebrada que encuentres.'),
(2,'tree','verde-oliva','verde-soft','verde','arch','tree',0,
 'Un árbol, varios hogares','Observa un árbol desde el suelo. Busca señales de vida en la corteza, entre las ramas y bajo las hojas. ¿Qué cambia de un nivel a otro?'),
(3,'bird','coral','azul-soft','ink','leaf','bird',-15,
 'Un mapa de cantos','Escucha durante dos minutos. Marca en un papel de dónde llega cada canto y distingue los sonidos cercanos de los lejanos.'),
(4,'butterfly','celeste','celeste-soft','azul','petal','leaf',15,
 'Visitas a una flor','Elige una flor y obsérvala cinco minutos sin tocarla. Anota qué animales se acercan, cuánto tiempo permanecen y hacia dónde vuelan.'),
(5,'sun','dorado','verde-soft','verde-oliva','ellipse','sun',15,
 'Explora la sombra','Compara la sombra de un árbol con la de un edificio. ¿Dónde se siente más fresco el aire? Anota una idea para dar sombra a un espacio de tu comunidad.'),
(6,'mountain','azul','azul-soft','ink','arch','tree',0,
 'Dibuja el horizonte','Traza el perfil del paisaje desde un punto conocido. Señala los espacios verdes y piensa por dónde podría desplazarse un ave entre ellos.'),
(7,'flower','coral','verde-soft','verde','petal','bulb',-15,
 'Colores en el jardín','Busca tres tonos distintos en las flores de tu entorno. Dibuja sus formas sin arrancarlas y compara cómo se agrupan los pétalos.'),
(8,'moon','azul-soft','azul-soft','ink','pebble','moon',15,
 'Cuando cae la tarde','Desde casa, escucha el entorno antes y después del atardecer. Registra qué sonidos aparecen y cuáles desaparecen.'),
(9,'leaves','verde','celeste-soft','verde','leaf','leaf',-15,
 'Una segunda mirada','Elige un rincón de tu barrio que quieras cuidar. Haz un dibujo de cómo está hoy y añade un cambio pequeño que podrías realizar esta semana.');

CREATE TEMPORARY TABLE cr9_eventos (
 id BIGINT UNSIGNED PRIMARY KEY, tema INT, ultimo INT, cantidad INT, ya_aplicado INT
);
CREATE TEMPORARY TABLE cr9_plan (
 id BIGINT UNSIGNED PRIMARY KEY, evento BIGINT UNSIGNED, tipo VARCHAR(40),
 forma VARCHAR(20), ancho VARCHAR(8), color VARCHAR(20), icono VARCHAR(24), decoracion VARCHAR(16)
);
CREATE TEMPORARY TABLE cr9_nuevas (
 evento BIGINT UNSIGNED, orden INT, tipo VARCHAR(40), titulo VARCHAR(180), contenido TEXT,
 forma VARCHAR(20), ancho VARCHAR(8), color VARCHAR(20), icono VARCHAR(24), lado VARCHAR(12),
 motivo VARCHAR(24), giro INT, PRIMARY KEY(evento,orden)
) DEFAULT CHARSET=utf8mb4;

START TRANSACTION;
SET @widget_id = (SELECT tipo_tarjeta_id FROM tipos_tarjeta WHERE codigo='DECORACION' AND activo=1);
SET @texto_id = (SELECT tipo_tarjeta_id FROM tipos_tarjeta WHERE codigo='TEXTO' AND activo=1);
INSERT INTO cr9_eventos
SELECT id, CASE
 WHEN nombre REGEXP 'agua|marino|océano|oceano|humedal|río|manglar|playa|arrecife' THEN 1
 WHEN nombre REGEXP 'bosque|árbol|arbol|forestal|reforest' THEN 2
 WHEN nombre REGEXP 'aves|ave migratoria|guacamaya|tucán' THEN 3
 WHEN nombre REGEXP 'poliniz|abeja|mariposa|insecto' THEN 4
 WHEN nombre REGEXP 'clima|climático|energía|sol |ozono' THEN 5
 WHEN nombre REGEXP 'montaña|suelo|parque nacional|área protegida' THEN 6
 WHEN nombre REGEXP 'flor|jardín|botánica|orquídea' THEN 7
 WHEN nombre REGEXP 'noche|nocturn|murciélago|hora del planeta' THEN 8
 WHEN nombre REGEXP 'recicl|residuo|limpieza|plástico|ambiente|tierra' THEN 9
 WHEN nombre REGEXP 'biodiversidad|vida silvestre|fauna' THEN 3
 ELSE 9 END,
 ultimo,cantidad,ya_aplicado
FROM (
 SELECT e.evento_id id, LOWER(e.titulo) nombre,
 COALESCE(MAX(t.orden),0) ultimo, COUNT(t.tarjeta_id) cantidad,
 MAX(CASE WHEN t.etiqueta='Explora tu entorno' AND t.tipo_tarjeta_id=@texto_id THEN 1 ELSE 0 END) ya_aplicado
 FROM eventos e JOIN estados_publicacion ep ON ep.estado_id=e.estado_id
 LEFT JOIN tarjetas_evento t ON t.evento_id=e.evento_id
 WHERE ep.codigo IN ('PUBLICADO','BORRADOR') AND EXISTS(SELECT 1 FROM evento_fechas f WHERE f.evento_id=e.evento_id)
 AND (@ids='' OR FIND_IN_SET(CAST(e.evento_id AS CHAR),@ids)>0)
 GROUP BY e.evento_id,e.titulo
) elegidos;

-- Conserva el orden, ancho, alto y posición de cada elemento existente.
-- Respeta las fotos, listas, cifras, widgets y los iconos elegidos manualmente.
INSERT INTO cr9_plan
SELECT a.id,a.evento,a.tipo,
 CASE WHEN a.tipo='IMAGEN' THEN 'rounded' WHEN a.tipo='LISTA' THEN 'editorial'
 WHEN a.tipo='ACCION' THEN 'capsule' WHEN MOD(a.pos,3)=1 THEN m.forma
 WHEN MOD(a.pos,3)=2 THEN 'oval' ELSE 'rounded' END,
 a.ancho,
 CASE WHEN a.tipo='ACCION' THEN 'verde-soft' WHEN a.tipo='CIFRA' THEN 'azul-soft'
 WHEN a.tipo='IMAGEN' THEN m.fondo WHEN a.tipo='LISTA' THEN 'celeste-soft'
 WHEN MOD(a.pos,3)=1 THEN m.contraste WHEN MOD(a.pos,3)=2 THEN m.fondo ELSE 'ink' END,
 CASE WHEN a.icono='auto' AND a.tipo='DETALLE' THEN m.icono ELSE a.icono END,
 CASE WHEN a.tipo='IMAGEN' THEN 'none' WHEN MOD(a.pos,3)=1 THEN 'organica'
 WHEN MOD(a.pos,3)=2 THEN 'minimal' ELSE 'waves' END
FROM (
 SELECT t.tarjeta_id id,t.evento_id evento,c.tema,tt.codigo tipo,t.tamano ancho,t.icono,
 ROW_NUMBER() OVER(PARTITION BY t.evento_id ORDER BY t.orden) pos
 FROM tarjetas_evento t JOIN cr9_eventos c ON c.id=t.evento_id
 JOIN tipos_tarjeta tt ON tt.tipo_tarjeta_id=t.tipo_tarjeta_id
 WHERE t.activo=1 AND tt.codigo<>'DECORACION' AND c.ya_aplicado=0
) a JOIN cr9_temas m ON m.n=a.tema;

-- Cierre de cada evento con una actividad y una ilustración complementaria.
INSERT INTO cr9_nuevas
SELECT c.id,c.ultimo+1,'TEXTO',m.titulo,m.texto,'rounded','7',m.fondo,'none',
 IF(MOD(c.tema,2)=0,'derecha','izquierda'),NULL,0
FROM cr9_eventos c JOIN cr9_temas m ON m.n=c.tema WHERE c.ya_aplicado=0;
INSERT INTO cr9_nuevas
SELECT c.id,c.ultimo+2,'DECORACION',m.motivo,NULL,'rounded','5',m.tinta,'none',
 IF(MOD(c.tema,2)=0,'izquierda','derecha'),m.motivo,m.giro
FROM cr9_eventos c JOIN cr9_temas m ON m.n=c.tema WHERE c.ya_aplicado=0;

SELECT e.evento_id,e.titulo,c.cantidad AS elementos_previos,c.ya_aplicado,m.motivo,m.fondo,m.contraste,
 m.titulo AS propuesta,m.texto AS actividad
FROM cr9_eventos c JOIN eventos e ON e.evento_id=c.id JOIN cr9_temas m ON m.n=c.tema ORDER BY c.id;
SELECT p.evento,t.orden,p.tipo,t.titulo,p.forma,p.color,p.icono,p.decoracion
FROM cr9_plan p JOIN tarjetas_evento t ON t.tarjeta_id=p.id ORDER BY p.evento,t.orden;

-- Puedes ajustar los temas en el CASE anterior antes de confirmar.
SET @ok = (@aplicar=1 AND @ids REGEXP '^[0-9]+(,[0-9]+){8}$'
 AND @widget_id IS NOT NULL AND @texto_id IS NOT NULL
 AND (SELECT COUNT(*) FROM cr9_eventos WHERE cantidad<=98 AND ultimo<=65533 AND ya_aplicado=0)=9
 AND (SELECT COUNT(*) FROM cr9_nuevas)=18);
SET SESSION sql_safe_updates = 0;
UPDATE tarjetas_evento t JOIN cr9_plan p ON p.id=t.tarjeta_id
SET t.forma=p.forma,t.color=p.color,t.icono=p.icono,t.decoracion=p.decoracion
WHERE @ok=1 AND t.tarjeta_id=p.id;
SET @actualizadas=ROW_COUNT();
SET SESSION sql_safe_updates = @seguro_anterior;
INSERT INTO tarjetas_evento
 (evento_id,tipo_tarjeta_id,orden,titulo,contenido,forma,tamano,color,icono,alineacion,
 etiqueta,decoracion,motivo,giro,escala,estilo_widget,alto,activo)
SELECT evento,IF(tipo='TEXTO',@texto_id,@widget_id),orden,titulo,contenido,forma,ancho,color,icono,lado,
 IF(tipo='TEXTO','Explora tu entorno',NULL),IF(tipo='TEXTO','minimal','none'),motivo,giro,100,'duotono',1,1
FROM cr9_nuevas WHERE @ok=1 ORDER BY evento,orden;
SET @agregadas=ROW_COUNT();
COMMIT;
SELECT IF(@ok=1,'Aplicado','Sin cambios. Revisa selección, modo, catálogo, capacidad y si ya se aplicó.') AS resultado,
 @actualizadas AS tarjetas_modificadas,@agregadas AS elementos_nuevos;
DROP TEMPORARY TABLE IF EXISTS cr9_temas,cr9_eventos,cr9_plan,cr9_nuevas;
