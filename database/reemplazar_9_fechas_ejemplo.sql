-- CREDIA | Reemplazo de 9 fechas por datos de demostración (MySQL 8 / Workbench)
-- ATENCIÓN: al confirmar se eliminan los eventos anteriores y sus fechas, tarjetas
-- y elementos de listas. No se eliminan usuarios, medios, roles ni catálogos.
-- Exporta una copia de seguridad de la base antes de aplicar. Usa una conexión
-- exclusiva, sin ediciones simultáneas ni transacciones previas abiertas.
-- Requiere el esquema actualizado de tarjetas y widgets (backend desplegado).
-- 1) Ejecutar completo con @aplicar=0 para consultar el plan.
-- 2) Ejecutar ROLLBACK; en esa conexión al terminar la consulta.
-- 3) Cambiar @aplicar a 1 y ejecutar completo con parada ante errores.
-- 4) Si el resultado dice LISTO PARA CONFIRMAR, ejecutar COMMIT; aparte.
--    Si aparece un error o el resultado difiere de lo esperado, ejecutar ROLLBACK;.
-- No se borran más de 9 eventos: se admite una base con 0 o exactamente 9.
-- Fechas de referencia: https://www.un.org/es/observances/environment
SET NAMES utf8mb4;
SET @aplicar=0;
SET @safe_anterior=@@SESSION.sql_safe_updates;
SET @prefijo=CONCAT('tmp-credia-',REPLACE(UUID(),'-',''),'-');

DROP TEMPORARY TABLE IF EXISTS cr_demo_eventos,cr_demo_cards,cr_demo_items,cr_demo_old,cr_demo_portadas;
CREATE TEMPORARY TABLE cr_demo_eventos(
 n INT PRIMARY KEY, mes INT, dia INT, titulo VARCHAR(200), slug VARCHAR(220),
 tema VARCHAR(20), descripcion TEXT, patron VARCHAR(200)
) DEFAULT CHARSET=utf8mb4;
INSERT INTO cr_demo_eventos VALUES
(1,2,2,'Día Mundial de los Humedales','dia-mundial-humedales','celeste','Lagunas, pantanos y manglares son lugares donde el agua da forma a la vida. En Honduras, proteger estos ecosistemas ayuda a conservar refugios de aves y peces, y a mantener la relación entre las comunidades, los ríos y el mar.','humedal|manglar'),
(2,3,3,'Día Mundial de la Vida Silvestre','dia-mundial-vida-silvestre','ink','La fauna y la flora silvestres forman redes de vida que sostienen nuestros ecosistemas. Esta fecha invita a conocerlas, respetar sus hábitats y reducir las amenazas que enfrentan.','vida silvestre|fauna|naturaleza|aves'),
(3,3,21,'Día Internacional de los Bosques','dia-internacional-bosques','verde-oliva','Los bosques conservan agua y suelo, capturan carbono y albergan una gran diversidad de organismos. En el paisaje hondureño conectan montañas, comunidades y fuentes de agua.','bosque|forestal|arbol|árbol'),
(4,3,22,'Día Mundial del Agua','dia-mundial-agua','azul-acciones','El agua conecta la salud humana con la de los ecosistemas. Cuidar las fuentes, evitar su contaminación y utilizarla de forma responsable son acciones que comienzan en casa y continúan a escala de cuenca.','agua'),
(5,4,22,'Día Internacional de la Madre Tierra','dia-internacional-madre-tierra','verde','La Tierra es un sistema de relaciones entre el suelo, el agua, la atmósfera y la vida. Esta fecha invita a reconocer cómo nuestras decisiones cotidianas influyen en la salud de ese sistema.','madre tierra|planeta tierra|día de la tierra|dia de la tierra'),
(6,5,22,'Día Internacional de la Diversidad Biológica','dia-internacional-diversidad-biologica','ink','La diversidad biológica abarca las diferencias entre organismos, poblaciones y ecosistemas. Honduras reúne ambientes terrestres, costeros y marinos que ofrecen múltiples oportunidades para aprender sobre esa diversidad.','biodiversidad|diversidad biol'),
(7,6,5,'Día Mundial del Medio Ambiente','dia-mundial-medio-ambiente','verde-oliva','La protección ambiental requiere decisiones individuales y colectivas. Esta jornada ofrece una oportunidad para observar los problemas de nuestro entorno inmediato y participar en soluciones sostenidas en el tiempo.','medio ambiente|ambiente'),
(8,6,8,'Día Mundial de los Océanos','dia-mundial-oceanos','azul-acciones','El océano conecta costas, cuencas y comunidades. En Honduras, el mar Caribe y el golfo de Fonseca son parte de paisajes donde la vida marina y las actividades humanas están estrechamente relacionadas.','oceano|océano|marino|marina'),
(9,12,11,'Día Internacional de las Montañas','dia-internacional-montanas','verde-oliva','Las montañas forman paisajes donde nacen fuentes de agua, se desarrollan distintos hábitats y viven comunidades con conocimientos valiosos. En Honduras son una parte esencial de la conexión entre cuencas y bosques.','montaña|montana');

CREATE TEMPORARY TABLE cr_demo_cards(
 n INT, orden INT, tipo VARCHAR(40), titulo VARCHAR(180), contenido TEXT,
 valor VARCHAR(60), boton VARCHAR(100), forma VARCHAR(20), ancho VARCHAR(8),
 color VARCHAR(20), etiqueta VARCHAR(80), icono VARCHAR(24), decoracion VARCHAR(16),
 alto INT, alineacion VARCHAR(12), motivo VARCHAR(24), giro INT, escala INT,
 estilo_widget VARCHAR(16), PRIMARY KEY(n,orden)
) DEFAULT CHARSET=utf8mb4;
INSERT INTO cr_demo_cards VALUES
(1,1,'DETALLE','Donde la tierra y el agua se encuentran','Un humedal no es terreno perdido. Sus plantas y suelos pueden retener agua, sedimentos y nutrientes. Además, muchas especies encuentran allí alimento, refugio y espacios para reproducirse.',NULL,NULL,'pebble','7','azul','Comprende el ecosistema','drop','organica',2,'izquierda',NULL,0,100,'duotono'),
(1,2,'DECORACION','wave',NULL,NULL,NULL,'rounded','5','turquesa',NULL,'none','none',1,'derecha','wave',-15,100,'duotono'),
(1,3,'CIFRA','Funciones de un humedal','Almacenar agua, ofrecer hábitat y ayudar a retener sedimentos.','3',NULL,'rounded','5','celeste-soft',NULL,'none','minimal',1,'derecha',NULL,0,100,'duotono'),
(1,4,'TEXTO','Manglares en la costa','Sus raíces crean espacios protegidos para muchos organismos acuáticos y ayudan a estabilizar la orilla.',NULL,NULL,'rounded','6','verde-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(1,5,'DETALLE','Un lugar para las aves','Las aguas poco profundas y las zonas de barro ofrecen alimento a aves residentes y migratorias.',NULL,NULL,'oval','6','azul',NULL,'drop','waves',1,'auto',NULL,0,100,'duotono'),
(1,6,'LISTA','Cómo proteger un humedal',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(1,7,'ACCION','Explora el agua de tu comunidad','Dibuja un mapa sencillo de los lugares donde se acumula el agua cuando llueve. Identifica qué sitios tienen vegetación y cuáles podrían necesitar atención.',NULL,'Hacer un mapa','rounded','7','verde-soft','Acción del día','none','organica',1,'derecha',NULL,0,100,'duotono'),
(1,8,'DECORACION','leaves',NULL,NULL,NULL,'rounded','5','verde',NULL,'none','none',1,'izquierda','leaves',15,90,'contorno'),
(2,1,'DETALLE','Cada especie tiene una función','Algunos animales dispersan semillas, otros polinizan flores y otros regulan poblaciones. Cuando un hábitat pierde especies, también pueden alterarse las relaciones que mantenían su equilibrio.',NULL,NULL,'leaf','6','ink','Comprende el ecosistema','bird','organica',2,'derecha',NULL,0,100,'duotono'),
(2,2,'DECORACION','bird',NULL,NULL,NULL,'rounded','6','coral',NULL,'none','none',1,'izquierda','bird',15,100,'duotono'),
(2,3,'CIFRA','Una pausa de observación','Dedica cinco minutos a observar sin acercarte ni alterar a los animales.','5 min',NULL,'rounded','6','azul-soft',NULL,'none','minimal',1,'izquierda',NULL,0,100,'duotono'),
(2,4,'TEXTO','La vida entre las ramas','Los árboles ofrecen lugares de descanso, refugio y alimento. Conservar distintos estratos de vegetación permite que convivan más especies.',NULL,NULL,'petal','6','celeste-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(2,5,'DETALLE','El comercio ilegal amenaza la fauna','Capturar animales para venderlos o tenerlos en casa puede afectar sus poblaciones y bienestar. Ante una situación sospechosa, avisa a las autoridades competentes.',NULL,NULL,'pebble','6','verde',NULL,'bird','waves',1,'auto',NULL,0,100,'duotono'),
(2,6,'LISTA','Observa sin intervenir',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(2,7,'ACCION','Un inventario de sonidos','Escucha el entorno y dibuja un mapa de los lugares de donde provienen los sonidos. No necesitas identificar todas las especies para apreciar la variedad de vida.',NULL,'Iniciar observación','rounded','7','verde-soft','Acción del día','none','organica',1,'izquierda',NULL,0,100,'duotono'),
(2,8,'DECORACION','butterfly',NULL,NULL,NULL,'rounded','5','celeste',NULL,'none','none',1,'derecha','butterfly',-30,90,'duotono'),
(3,1,'DETALLE','El bosque es más que árboles','Debajo del dosel hay hongos, plantas, insectos y microorganismos que transforman nutrientes y sostienen la regeneración del bosque. Cada estrato se relaciona con los demás.',NULL,NULL,'arch','5','verde','Comprende el ecosistema','tree','organica',2,'izquierda',NULL,0,100,'duotono'),
(3,2,'DECORACION','tree',NULL,NULL,NULL,'rounded','7','verde-oliva',NULL,'none','none',1,'derecha','tree',-15,100,'duotono'),
(3,3,'CIFRA','Estratos para observar','Copa de los árboles, vegetación intermedia y suelo del bosque.','3',NULL,'rounded','7','verde-soft',NULL,'none','minimal',1,'derecha',NULL,0,100,'duotono'),
(3,4,'TEXTO','Raíces que cuidan el suelo','Las raíces y la hojarasca reducen el impacto directo de la lluvia sobre el suelo y pueden favorecer su estabilidad.',NULL,NULL,'rounded','6','verde-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(3,5,'DETALLE','Conectar fragmentos','Los corredores de vegetación ayudan a muchos organismos a desplazarse entre áreas de hábitat, encontrar alimento y reproducirse.',NULL,NULL,'oval','6','azul',NULL,'tree','waves',1,'auto',NULL,0,100,'duotono'),
(3,6,'LISTA','Una visita responsable al bosque',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(3,7,'ACCION','Adopta una mirada al bosque','Observa un árbol cercano. Describe su copa, su tronco y el suelo que lo rodea. Identifica qué organismos podrían encontrar refugio en cada nivel.',NULL,'Explorar un árbol','rounded','7','verde-soft','Acción del día','none','organica',1,'derecha',NULL,0,100,'duotono'),
(3,8,'DECORACION','leaves',NULL,NULL,NULL,'rounded','5','verde',NULL,'none','none',1,'izquierda','leaves',15,90,'duotono'),
(4,1,'DETALLE','Todo empieza en una cuenca','El agua que cae sobre una superficie puede infiltrarse, evaporarse o fluir hacia ríos y quebradas. Lo que sucede en las partes altas de una cuenca afecta también a quienes viven aguas abajo.',NULL,NULL,'ellipse','7','azul','Comprende el ecosistema','drop','organica',2,'derecha',NULL,0,100,'duotono'),
(4,2,'DECORACION','wave',NULL,NULL,NULL,'rounded','5','azul',NULL,'none','none',1,'izquierda','wave',15,100,'duotono'),
(4,3,'CIFRA','Auditoría en casa','Durante un día, identifica momentos en que puedes evitar el desperdicio de agua.','1 día',NULL,'rounded','5','celeste-soft',NULL,'none','minimal',1,'izquierda',NULL,0,100,'duotono'),
(4,4,'TEXTO','Agua clara no siempre es segura','La apariencia no garantiza que el agua esté libre de contaminantes o microorganismos. Usa agua de fuentes seguras para beber.',NULL,NULL,'petal','6','celeste-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(4,5,'DETALLE','El bosque y la infiltración','Los suelos cubiertos de vegetación pueden favorecer la infiltración del agua. La compactación y las superficies impermeables cambian el escurrimiento.',NULL,NULL,'pebble','6','verde',NULL,'drop','waves',1,'auto',NULL,0,100,'duotono'),
(4,6,'LISTA','Cinco hábitos para cuidar el agua',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(4,7,'ACCION','Un compromiso en tu hogar','Elige un hábito de ahorro y registra durante una semana cuántas veces lo cumples. Comparte lo que aprendiste con tu familia.',NULL,'Elegir un compromiso','rounded','7','verde-soft','Acción del día','none','organica',1,'izquierda',NULL,0,100,'duotono'),
(4,8,'DECORACION','sun',NULL,NULL,NULL,'rounded','5','dorado',NULL,'none','none',1,'derecha','sun',-30,90,'contorno'),
(5,1,'DETALLE','Nuestras decisiones dejan huella','La producción y transporte de los bienes que usamos requieren recursos y generan residuos. Elegir lo necesario, mantener lo que tenemos y reparar objetos ayuda a reducir esa presión.',NULL,NULL,'petal','6','verde-oliva','Comprende el ecosistema','leaf','organica',2,'izquierda',NULL,0,100,'duotono'),
(5,2,'DECORACION','leaves',NULL,NULL,NULL,'rounded','6','verde',NULL,'none','none',1,'derecha','leaves',-15,100,'duotono'),
(5,3,'CIFRA','Acciones antes de desechar','Reducir lo que compras, reutilizar lo disponible y separar los materiales recuperables.','3',NULL,'rounded','6','verde-soft',NULL,'none','minimal',1,'derecha',NULL,0,100,'duotono'),
(5,4,'TEXTO','Suelos llenos de vida','Los microorganismos y pequeños animales participan en la transformación de materia orgánica y en la circulación de nutrientes.',NULL,NULL,'rounded','6','verde-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(5,5,'DETALLE','Una ciudad también tiene naturaleza','Jardines, árboles y espacios verdes pueden ofrecer alimento y refugio, sombra y lugares agradables para las personas.',NULL,NULL,'oval','6','azul',NULL,'leaf','waves',1,'auto',NULL,0,100,'duotono'),
(5,6,'LISTA','Un día con menos residuos',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(5,7,'ACCION','Transforma un objeto','Encuentra un recipiente o material limpio que ya tienes y piensa en un uso útil antes de descartarlo. Diseña una pequeña solución para tu hogar.',NULL,'Crear una segunda vida','rounded','7','verde-soft','Acción del día','none','organica',1,'derecha',NULL,0,100,'duotono'),
(5,8,'DECORACION','flower',NULL,NULL,NULL,'rounded','5','coral',NULL,'none','none',1,'izquierda','flower',15,90,'duotono'),
(6,1,'DETALLE','La biodiversidad sostiene conexiones','Las especies no viven aisladas. La variedad de plantas, animales, hongos y microorganismos permite numerosas relaciones de alimentación, reproducción y cooperación que mantienen el funcionamiento de los ecosistemas.',NULL,NULL,'leaf','5','ink','Comprende el ecosistema','bulb','organica',2,'derecha',NULL,0,100,'duotono'),
(6,2,'DECORACION','butterfly',NULL,NULL,NULL,'rounded','7','celeste',NULL,'none','none',1,'izquierda','butterfly',15,100,'duotono'),
(6,3,'CIFRA','Niveles de diversidad','Diversidad genética, de especies y de ecosistemas.','3',NULL,'rounded','7','azul-soft',NULL,'none','minimal',1,'izquierda',NULL,0,100,'duotono'),
(6,4,'TEXTO','Polinizadores y flores','Muchas plantas necesitan transportar polen para producir frutos y semillas. Diferentes insectos, aves y otros animales pueden participar en ese proceso.',NULL,NULL,'petal','6','celeste-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(6,5,'DETALLE','Variedad dentro de una especie','Las diferencias genéticas entre individuos pueden ser importantes para que las poblaciones respondan a cambios ambientales.',NULL,NULL,'pebble','6','verde',NULL,'bulb','waves',1,'auto',NULL,0,100,'duotono'),
(6,6,'LISTA','Un jardín que favorezca la vida',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(6,7,'ACCION','Pequeño registro de biodiversidad','Durante cinco minutos, anota los tipos de plantas, aves e insectos que observes. Repite en otro lugar y compara tus registros sin capturar ningún organismo.',NULL,'Registrar especies','rounded','7','verde-soft','Acción del día','none','organica',1,'izquierda',NULL,0,100,'duotono'),
(6,8,'DECORACION','bird',NULL,NULL,NULL,'rounded','5','coral',NULL,'none','none',1,'derecha','bird',-30,90,'duotono'),
(7,1,'DETALLE','Del problema local a la acción','Los residuos, la pérdida de vegetación y la contaminación afectan a las personas y a otros seres vivos. Reconocer una situación concreta y colaborar con la comunidad permite diseñar acciones ajustadas a sus necesidades.',NULL,NULL,'pebble','7','verde','Comprende el ecosistema','check','organica',2,'izquierda',NULL,0,100,'duotono'),
(7,2,'DECORACION','sun',NULL,NULL,NULL,'rounded','5','dorado',NULL,'none','none',1,'derecha','sun',-15,100,'duotono'),
(7,3,'CIFRA','Un pequeño cambio medible','Elige una acción ambiental sencilla y observa durante una semana si logras mantenerla.','7 días',NULL,'rounded','5','verde-soft',NULL,'none','minimal',1,'derecha',NULL,0,100,'duotono'),
(7,4,'TEXTO','El reto de los residuos','Separar los materiales facilita su gestión cuando existe un sistema local que puede recibirlos. Reducir el consumo sigue siendo una acción importante.',NULL,NULL,'rounded','6','verde-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(7,5,'DETALLE','Los espacios verdes importan','La vegetación urbana puede aportar sombra, refugio y otras oportunidades de bienestar, especialmente cuando se cuida a lo largo del tiempo.',NULL,NULL,'oval','6','azul',NULL,'check','waves',1,'auto',NULL,0,100,'duotono'),
(7,6,'LISTA','Organiza una acción comunitaria',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(7,7,'ACCION','Reto de siete días','Escoge un cambio alcanzable, como evitar una bolsa desechable o cuidar una planta. Lleva un registro y reflexiona sobre qué te ayudó a mantenerlo.',NULL,'Comenzar mi reto','rounded','7','verde-soft','Acción del día','none','organica',1,'derecha',NULL,0,100,'duotono'),
(7,8,'DECORACION','tree',NULL,NULL,NULL,'rounded','5','verde-oliva',NULL,'none','none',1,'izquierda','tree',15,90,'contorno'),
(8,1,'DETALLE','Lo que ocurre en tierra llega al mar','Los ríos y las escorrentías pueden transportar residuos y contaminantes desde zonas alejadas de la costa. Cuidar las cuencas es también una manera de proteger los hábitats marinos.',NULL,NULL,'oval','6','azul','Comprende el ecosistema','drop','organica',2,'derecha',NULL,0,100,'duotono'),
(8,2,'DECORACION','wave',NULL,NULL,NULL,'rounded','6','turquesa',NULL,'none','none',1,'izquierda','wave',15,100,'duotono'),
(8,3,'CIFRA','Del río al océano','Imagina el viaje de una gota de agua desde tu comunidad hasta el mar.','1 ruta',NULL,'rounded','6','celeste-soft',NULL,'none','minimal',1,'izquierda',NULL,0,100,'duotono'),
(8,4,'TEXTO','Arrecifes y praderas marinas','Son ecosistemas diferentes que ofrecen refugio y alimento a numerosos organismos. Protegerlos requiere atender impactos locales y cambios ambientales globales.',NULL,NULL,'petal','6','celeste-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(8,5,'DETALLE','Reducir el plástico desde el origen','Los fragmentos de plástico pueden persistir en el ambiente. Reducir los productos de un solo uso y disponer adecuadamente los residuos ayuda a limitar su llegada al agua.',NULL,NULL,'pebble','6','verde',NULL,'drop','waves',1,'auto',NULL,0,100,'duotono'),
(8,6,'LISTA','Cuida la costa',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(8,7,'ACCION','Conecta tu comunidad con el mar','Dibuja el trayecto hipotético del agua desde una calle de tu barrio hasta una quebrada. Marca dónde podrían entrar residuos y plantea una forma de evitarlo.',NULL,'Dibujar la ruta','rounded','7','verde-soft','Acción del día','none','organica',1,'izquierda',NULL,0,100,'duotono'),
(8,8,'DECORACION','moon',NULL,NULL,NULL,'rounded','5','azul-soft',NULL,'none','none',1,'derecha','moon',-30,90,'duotono'),
(9,1,'DETALLE','Del bosque de montaña al valle','El relieve, la temperatura y la humedad cambian con la elevación. Estas diferencias crean condiciones para distintos organismos y afectan el recorrido del agua desde las zonas altas hasta las tierras bajas.',NULL,NULL,'arch','5','verde-oliva','Comprende el ecosistema','tree','organica',2,'izquierda',NULL,0,100,'duotono'),
(9,2,'DECORACION','mountain',NULL,NULL,NULL,'rounded','7','azul',NULL,'none','none',1,'derecha','mountain',-15,100,'duotono'),
(9,3,'CIFRA','Elementos del paisaje','Relieve, cobertura vegetal y caminos del agua.','3',NULL,'rounded','7','azul-soft',NULL,'none','minimal',1,'derecha',NULL,0,100,'duotono'),
(9,4,'TEXTO','La vegetación de las laderas','La cobertura vegetal ayuda a proteger el suelo frente a la erosión. Su conservación es especialmente relevante en terrenos con pendientes pronunciadas.',NULL,NULL,'rounded','6','verde-soft','Conoce más','none','minimal',1,'auto',NULL,0,100,'duotono'),
(9,5,'DETALLE','Comunidades y cuencas','Las decisiones tomadas en las zonas altas de una cuenca pueden influir en la calidad del agua y del suelo en las zonas bajas.',NULL,NULL,'oval','6','azul',NULL,'tree','waves',1,'auto',NULL,0,100,'duotono'),
(9,6,'LISTA','Recorre una montaña con respeto',NULL,NULL,NULL,'editorial','full','gris','Guía práctica','list','minimal',1,'auto',NULL,0,100,'duotono'),
(9,7,'ACCION','Dibuja tu paisaje','Desde un sitio seguro, observa el perfil de una montaña o colina. Marca áreas de vegetación y los caminos que seguiría el agua después de una lluvia.',NULL,'Dibujar el horizonte','rounded','7','verde-soft','Acción del día','none','organica',1,'derecha',NULL,0,100,'duotono'),
(9,8,'DECORACION','sun',NULL,NULL,NULL,'rounded','5','dorado',NULL,'none','none',1,'izquierda','sun',15,90,'duotono');

CREATE TEMPORARY TABLE cr_demo_items(
 n INT, tarjeta_orden INT, item_orden INT, contenido TEXT,
 PRIMARY KEY(n,tarjeta_orden,item_orden)
) DEFAULT CHARSET=utf8mb4;
INSERT INTO cr_demo_items VALUES
(1,6,1,'No deposites basura ni aceites en cunetas, lagunas o quebradas.'),
(1,6,2,'Observa las aves desde una distancia prudente.'),
(1,6,3,'Respeta la vegetación de las orillas y los senderos señalizados.'),
(1,6,4,'Participa en actividades de restauración coordinadas por organizaciones locales.'),
(2,6,1,'Usa binoculares o el zoom de tu cámara desde lejos.'),
(2,6,2,'Evita alimentar, tocar o perseguir animales silvestres.'),
(2,6,3,'Mantén a tus mascotas bajo control cerca de zonas naturales.'),
(2,6,4,'No compres especies silvestres capturadas ni productos de origen ilegal.'),
(3,6,1,'Camina por senderos permitidos y evita abrir atajos.'),
(3,6,2,'Lleva agua en un recipiente reutilizable.'),
(3,6,3,'Deja hongos, plantas, ramas y animales en su lugar.'),
(3,6,4,'No enciendas fuego y reporta señales de incendio a las autoridades.'),
(4,6,1,'Cierra el grifo mientras te cepillas los dientes.'),
(4,6,2,'Reporta fugas y repara las que puedas de forma segura.'),
(4,6,3,'No viertas aceite, pintura o medicamentos al desagüe.'),
(4,6,4,'Usa solamente el agua necesaria al lavar y limpiar.'),
(4,6,5,'Mantén los residuos fuera de ríos, canales y drenajes.'),
(5,6,1,'Revisa qué tienes antes de comprar algo nuevo.'),
(5,6,2,'Lleva una botella reutilizable y una bolsa de tela.'),
(5,6,3,'Separa los residuos que tu servicio local pueda recuperar.'),
(5,6,4,'Repara o dona objetos que aún sean útiles.'),
(6,6,1,'Observa qué especies visitan las plantas de tu comunidad.'),
(6,6,2,'Prefiere plantas nativas adecuadas al lugar.'),
(6,6,3,'Evita aplicar productos químicos innecesarios.'),
(6,6,4,'Conserva espacios de vegetación y procura que estén conectados.'),
(7,6,1,'Identifica un problema concreto de tu entorno.'),
(7,6,2,'Consulta con vecinos y responsables del lugar.'),
(7,6,3,'Planifica una acción segura y define quién hará cada tarea.'),
(7,6,4,'Registra resultados y acuerda cómo mantener las mejoras.'),
(8,6,1,'Recoge tus propios residuos al abandonar la playa.'),
(8,6,2,'No retires corales, organismos ni otros elementos vivos.'),
(8,6,3,'Respeta las zonas señalizadas y las instrucciones de los guías.'),
(8,6,4,'Evita objetos desechables y no arrojes basura al agua.'),
(9,6,1,'Consulta las condiciones del tiempo y las reglas del lugar.'),
(9,6,2,'Camina por senderos autorizados y mantén distancia de bordes peligrosos.'),
(9,6,3,'Lleva contigo todos tus residuos.'),
(9,6,4,'Respeta los cultivos, propiedades y costumbres de las comunidades.');

CREATE TEMPORARY TABLE cr_demo_old(id BIGINT UNSIGNED PRIMARY KEY);
CREATE TEMPORARY TABLE cr_demo_portadas(n INT PRIMARY KEY, media_id BIGINT UNSIGNED NULL);
START TRANSACTION;
INSERT INTO cr_demo_old SELECT evento_id FROM eventos;
INSERT INTO cr_demo_portadas
SELECT p.n, (SELECT m.media_id FROM eventos e JOIN medios m ON m.media_id=e.portada_media_id
 WHERE LOWER(e.titulo) REGEXP p.patron
 ORDER BY e.evento_id LIMIT 1)
FROM cr_demo_eventos p;

SET @previos=(SELECT COUNT(*) FROM cr_demo_old);
SET @categoria=(SELECT categoria_id FROM categorias_evento WHERE codigo='EFEMERIDE_MUNDIAL' AND activo=1);
SET @estado=(SELECT estado_id FROM estados_publicacion WHERE codigo='PUBLICADO');
SET @autor=(SELECT MIN(u.usuario_id) FROM usuarios u JOIN usuario_roles ur ON ur.usuario_id=u.usuario_id
 JOIN roles r ON r.rol_id=ur.rol_id WHERE u.activo=1 AND r.codigo='ADMINISTRADOR');
SET @autor=COALESCE(@autor,(SELECT MIN(u.usuario_id) FROM usuarios u JOIN usuario_roles ur ON ur.usuario_id=u.usuario_id
 JOIN roles r ON r.rol_id=ur.rol_id WHERE u.activo=1 AND r.codigo='EDITOR'));
SET @tipos=(SELECT COUNT(*) FROM tipos_tarjeta WHERE activo=1 AND codigo IN ('DETALLE','CIFRA','TEXTO','LISTA','ACCION','DECORACION'));
SET @columnas=(SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tarjetas_evento'
 AND COLUMN_NAME IN ('etiqueta','icono','decoracion','alto','alineacion','motivo','giro','escala','estilo_widget'));
SET @ok=(@aplicar=1 AND @previos IN (0,9) AND @categoria IS NOT NULL AND @estado IS NOT NULL
 AND @autor IS NOT NULL AND @tipos=6 AND @columnas=9
 AND (SELECT COUNT(*) FROM cr_demo_eventos)=9 AND (SELECT COUNT(*) FROM cr_demo_cards)=72
 AND (SELECT COUNT(*) FROM cr_demo_items)=37);

SELECT DATABASE() AS base_actual,@previos AS eventos_anteriores,@autor AS autor,@aplicar AS aplicar,
 @tipos AS tipos_disponibles,@columnas AS columnas_presentacion,@ok AS requisitos_cumplidos;
SELECT e.evento_id,e.titulo,e.slug FROM eventos e JOIN cr_demo_old o ON o.id=e.evento_id ORDER BY e.evento_id;
SELECT p.n,p.dia,p.mes,p.titulo,p.tema,m.media_id AS portada_reutilizada
 FROM cr_demo_eventos p JOIN cr_demo_portadas m ON m.n=p.n ORDER BY p.n;
SELECT n,orden,tipo,titulo,forma,ancho,alto,alineacion,color,motivo FROM cr_demo_cards ORDER BY n,orden;

-- Primero se construye el conjunto nuevo. Los anteriores siguen existiendo.
INSERT INTO eventos
 (categoria_id,estado_id,titulo,etiqueta,descripcion,slug,portada_media_id,portada_alt,tema_portada,
 estilo_portada,creado_por,actualizado_por,publicado_en)
SELECT @categoria,@estado,p.titulo,'Efeméride ambiental',p.descripcion,CONCAT(@prefijo,p.slug),
 m.media_id,IF(m.media_id IS NOT NULL,p.titulo,NULL),p.tema,'fullbleed',@autor,@autor,NOW()
FROM cr_demo_eventos p JOIN cr_demo_portadas m ON m.n=p.n WHERE @ok=1 ORDER BY p.n;

INSERT INTO evento_fechas (evento_id,tipo_recurrencia,mes,dia)
SELECT e.evento_id,'ANUAL',p.mes,p.dia
FROM cr_demo_eventos p JOIN eventos e ON e.slug=CONCAT(@prefijo,p.slug) WHERE @ok=1;

INSERT INTO tarjetas_evento
 (evento_id,tipo_tarjeta_id,orden,titulo,contenido,valor_destacado,texto_boton,forma,tamano,color,
 etiqueta,icono,decoracion,alto,alineacion,motivo,giro,escala,estilo_widget,activo)
SELECT e.evento_id,t.tipo_tarjeta_id,c.orden,c.titulo,c.contenido,c.valor,c.boton,c.forma,c.ancho,c.color,
 c.etiqueta,c.icono,c.decoracion,c.alto,c.alineacion,c.motivo,c.giro,c.escala,c.estilo_widget,1
FROM cr_demo_cards c JOIN cr_demo_eventos p ON p.n=c.n JOIN eventos e ON e.slug=CONCAT(@prefijo,p.slug)
JOIN tipos_tarjeta t ON t.codigo=c.tipo AND t.activo=1 WHERE @ok=1 ORDER BY c.n,c.orden;

INSERT INTO tarjeta_lista_items(tarjeta_id,orden,contenido)
SELECT c.tarjeta_id,i.item_orden,i.contenido
FROM cr_demo_items i JOIN cr_demo_eventos p ON p.n=i.n JOIN eventos e ON e.slug=CONCAT(@prefijo,p.slug)
JOIN tarjetas_evento c ON c.evento_id=e.evento_id AND c.orden=i.tarjeta_orden WHERE @ok=1;

-- Comprueba que todos los eventos, fechas, tarjetas y listas se hayan construido
-- antes de eliminar los anteriores. La sesión queda abierta para revisar.
SET @nuevos=(SELECT COUNT(*) FROM eventos WHERE LEFT(slug,CHAR_LENGTH(@prefijo))=@prefijo);
SET @fechas=(SELECT COUNT(*) FROM evento_fechas f JOIN eventos e ON e.evento_id=f.evento_id WHERE LEFT(e.slug,CHAR_LENGTH(@prefijo))=@prefijo);
SET @tarjetas=(SELECT COUNT(*) FROM tarjetas_evento c JOIN eventos e ON e.evento_id=c.evento_id WHERE LEFT(e.slug,CHAR_LENGTH(@prefijo))=@prefijo);
SET @items=(SELECT COUNT(*) FROM tarjeta_lista_items i JOIN tarjetas_evento c ON c.tarjeta_id=i.tarjeta_id
 JOIN eventos e ON e.evento_id=c.evento_id WHERE LEFT(e.slug,CHAR_LENGTH(@prefijo))=@prefijo);
SET @listo=(@ok=1 AND @nuevos=9 AND @fechas=9 AND @tarjetas=72 AND @items=37
 AND (SELECT COUNT(*) FROM eventos)=@previos+9);

SET SESSION sql_safe_updates=0;
DELETE e FROM eventos e JOIN cr_demo_old o ON o.id=e.evento_id WHERE @listo=1;
SET @borrados=ROW_COUNT();
UPDATE eventos e JOIN cr_demo_eventos p ON e.slug=CONCAT(@prefijo,p.slug)
 SET e.slug=CONCAT('demo-',p.slug) WHERE @listo=1 AND @borrados=@previos;
SET @renombrados=ROW_COUNT();
SET SESSION sql_safe_updates=@safe_anterior;

SELECT IF(@aplicar=0,'VISTA PREVIA: sin cambios',
 IF(@listo=1 AND @borrados=@previos AND @renombrados=9,'LISTO PARA CONFIRMAR: ejecuta COMMIT;',
 'NO CONFIRMAR: ejecuta ROLLBACK;')) AS resultado,
 @borrados AS eventos_eliminados,@nuevos AS eventos_nuevos,@fechas AS fechas_nuevas,
 @tarjetas AS tarjetas_nuevas,@items AS puntos_de_listas,@renombrados AS enlaces_finales;
SELECT e.evento_id,e.titulo,e.slug,f.dia,f.mes,e.portada_media_id
 FROM eventos e JOIN evento_fechas f ON f.evento_id=e.evento_id ORDER BY f.mes,f.dia,e.evento_id;
-- IMPORTANTE: NO se ejecuta COMMIT aquí. Verifica el resultado y confirma
-- explícitamente con COMMIT; o revierte con ROLLBACK; en la misma conexión.
