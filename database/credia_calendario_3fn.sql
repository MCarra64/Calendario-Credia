-- ============================================================================
-- CREDIA - CALENDARIO AMBIENTAL
-- Modelo relacional en Tercera Forma Normal (3FN)
-- Compatible con MySQL 8.0.16 o superior.
--
-- Alcance:
--   * Fechas de calendario y recurrencias anuales.
--   * Celebraciones y actividades asociadas a las fechas.
--   * Tarjetas dinámicas personalizadas para cada evento.
--   * Imágenes, usuarios y roles administrativos.
--
-- No incluye datos de especies, lecturas breves ni módulos educativos.
--
-- IMPORTANTE:
--   * Este script NO elimina tablas ni datos existentes.
--   * Está preparado para ejecutarse sobre la base vacía
--     `credia_calendario`.
--   * Las contraseñas se guardan como hash generado por el backend.
--     No se crea un usuario con contraseña predeterminada.
-- ============================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS credia_calendario
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE credia_calendario;

-- ============================================================================
-- 1. CATALOGOS DE EVENTOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS categorias_evento (
  categoria_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo       VARCHAR(50)  NOT NULL,
  nombre       VARCHAR(100) NOT NULL,
  descripcion  VARCHAR(255) NULL,
  activo       BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (categoria_id),
  UNIQUE KEY uq_categorias_evento_codigo (codigo),
  CONSTRAINT chk_categorias_evento_codigo
    CHECK (CHAR_LENGTH(TRIM(codigo)) > 0),
  CONSTRAINT chk_categorias_evento_nombre
    CHECK (CHAR_LENGTH(TRIM(nombre)) > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS estados_publicacion (
  estado_id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo    VARCHAR(30) NOT NULL,
  nombre    VARCHAR(80) NOT NULL,
  PRIMARY KEY (estado_id),
  UNIQUE KEY uq_estados_publicacion_codigo (codigo),
  CONSTRAINT chk_estados_publicacion_codigo
    CHECK (CHAR_LENGTH(TRIM(codigo)) > 0),
  CONSTRAINT chk_estados_publicacion_nombre
    CHECK (CHAR_LENGTH(TRIM(nombre)) > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 2. USUARIOS Y ROLES DEL PANEL ADMINISTRATIVO
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
  usuario_id     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_completo VARCHAR(150) NOT NULL,
  correo         VARCHAR(190) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id),
  UNIQUE KEY uq_usuarios_correo (correo),
  CONSTRAINT chk_usuarios_nombre
    CHECK (CHAR_LENGTH(TRIM(nombre_completo)) > 0),
  CONSTRAINT chk_usuarios_correo
    CHECK (CHAR_LENGTH(TRIM(correo)) > 0),
  CONSTRAINT chk_usuarios_password_hash
    CHECK (CHAR_LENGTH(password_hash) > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
  rol_id  SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo  VARCHAR(40) NOT NULL,
  nombre  VARCHAR(80) NOT NULL,
  PRIMARY KEY (rol_id),
  UNIQUE KEY uq_roles_codigo (codigo),
  CONSTRAINT chk_roles_codigo CHECK (CHAR_LENGTH(TRIM(codigo)) > 0),
  CONSTRAINT chk_roles_nombre CHECK (CHAR_LENGTH(TRIM(nombre)) > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario_roles (
  usuario_id BIGINT UNSIGNED NOT NULL,
  rol_id     SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (usuario_id, rol_id),
  KEY idx_usuario_roles_rol (rol_id),
  CONSTRAINT fk_usuario_roles_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (usuario_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_usuario_roles_rol
    FOREIGN KEY (rol_id) REFERENCES roles (rol_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 3. ARCHIVOS MULTIMEDIA
-- Los archivos se guardan en el servidor o almacenamiento externo.
-- MySQL conserva su ruta y metadatos, no el archivo Base64.
-- ============================================================================

CREATE TABLE IF NOT EXISTS medios (
  media_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_original VARCHAR(255) NOT NULL,
  ruta_archivo   VARCHAR(500) NOT NULL,
  tipo_mime      VARCHAR(100) NOT NULL,
  tamanio_bytes  BIGINT UNSIGNED NOT NULL,
  ancho_px       INT UNSIGNED NULL,
  alto_px        INT UNSIGNED NULL,
  subido_por     BIGINT UNSIGNED NULL,
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (media_id),
  UNIQUE KEY uq_medios_ruta_archivo (ruta_archivo),
  KEY idx_medios_subido_por (subido_por),
  CONSTRAINT fk_medios_usuario
    FOREIGN KEY (subido_por) REFERENCES usuarios (usuario_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_medios_nombre
    CHECK (CHAR_LENGTH(TRIM(nombre_original)) > 0),
  CONSTRAINT chk_medios_ruta
    CHECK (CHAR_LENGTH(TRIM(ruta_archivo)) > 0),
  CONSTRAINT chk_medios_tipo_mime
    CHECK (tipo_mime LIKE 'image/%'),
  CONSTRAINT chk_medios_tamanio
    CHECK (tamanio_bytes > 0),
  CONSTRAINT chk_medios_ancho
    CHECK (ancho_px IS NULL OR ancho_px > 0),
  CONSTRAINT chk_medios_alto
    CHECK (alto_px IS NULL OR alto_px > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 4. EVENTOS / CELEBRACIONES / ACTIVIDADES
-- ============================================================================

CREATE TABLE IF NOT EXISTS eventos (
  evento_id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  categoria_id       SMALLINT UNSIGNED NOT NULL,
  estado_id          TINYINT UNSIGNED NOT NULL,
  titulo             VARCHAR(200) NOT NULL,
  etiqueta           VARCHAR(100) NULL,
  descripcion        TEXT NULL,
  ubicacion          VARCHAR(180) NULL,
  slug               VARCHAR(220) NOT NULL,
  portada_media_id   BIGINT UNSIGNED NULL,
  portada_alt        VARCHAR(255) NULL,
  tema_portada       ENUM('ink', 'azul', 'celeste', 'verde', 'verde-oliva', 'gris', 'blanco', 'azul-acciones')
                     NOT NULL DEFAULT 'ink',
  estilo_portada     ENUM('fullbleed', 'oval', 'framed')
                     NOT NULL DEFAULT 'fullbleed',
  creado_por         BIGINT UNSIGNED NOT NULL,
  actualizado_por    BIGINT UNSIGNED NULL,
  publicado_en       DATETIME NULL,
  creado_en          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (evento_id),
  UNIQUE KEY uq_eventos_slug (slug),
  KEY idx_eventos_estado_categoria (estado_id, categoria_id),
  KEY idx_eventos_creado_por (creado_por),
  KEY idx_eventos_actualizado_por (actualizado_por),
  KEY idx_eventos_portada_media (portada_media_id),
  CONSTRAINT fk_eventos_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias_evento (categoria_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_eventos_estado
    FOREIGN KEY (estado_id) REFERENCES estados_publicacion (estado_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_eventos_portada_media
    FOREIGN KEY (portada_media_id) REFERENCES medios (media_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_eventos_creado_por
    FOREIGN KEY (creado_por) REFERENCES usuarios (usuario_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_eventos_actualizado_por
    FOREIGN KEY (actualizado_por) REFERENCES usuarios (usuario_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_eventos_titulo
    CHECK (CHAR_LENGTH(TRIM(titulo)) > 0),
  CONSTRAINT chk_eventos_slug
    CHECK (CHAR_LENGTH(TRIM(slug)) > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 5. FECHAS DEL EVENTO
-- UNICA: fecha específica, por ejemplo 2027-12-08.
-- ANUAL: día y mes recurrentes, por ejemplo 20 de mayo.
-- ============================================================================

CREATE TABLE IF NOT EXISTS evento_fechas (
  evento_fecha_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  evento_id       BIGINT UNSIGNED NOT NULL,
  tipo_recurrencia ENUM('UNICA', 'ANUAL') NOT NULL,
  fecha_unica     DATE NULL,
  mes             TINYINT UNSIGNED NULL,
  dia             TINYINT UNSIGNED NULL,
  anio_inicio     SMALLINT UNSIGNED NULL,
  anio_fin        SMALLINT UNSIGNED NULL,
  PRIMARY KEY (evento_fecha_id),
  UNIQUE KEY uq_evento_fecha_unica (evento_id, fecha_unica),
  UNIQUE KEY uq_evento_fecha_anual (evento_id, mes, dia),
  KEY idx_evento_fechas_fecha_unica (fecha_unica),
  KEY idx_evento_fechas_anual (mes, dia, anio_inicio, anio_fin),
  CONSTRAINT fk_evento_fechas_evento
    FOREIGN KEY (evento_id) REFERENCES eventos (evento_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_evento_fechas_configuracion
    CHECK (
      (
        tipo_recurrencia = 'UNICA'
        AND fecha_unica IS NOT NULL
        AND mes IS NULL
        AND dia IS NULL
        AND anio_inicio IS NULL
        AND anio_fin IS NULL
      )
      OR
      (
        tipo_recurrencia = 'ANUAL'
        AND fecha_unica IS NULL
        AND mes IS NOT NULL
        AND dia IS NOT NULL
        AND mes BETWEEN 1 AND 12
        AND dia BETWEEN 1 AND 31
        AND (anio_inicio IS NULL OR anio_inicio BETWEEN 1000 AND 9999)
        AND (anio_fin IS NULL OR anio_fin BETWEEN 1000 AND 9999)
        AND (anio_inicio IS NULL OR anio_fin IS NULL OR anio_fin >= anio_inicio)
        AND (
          (mes IN (1, 3, 5, 7, 8, 10, 12) AND dia <= 31)
          OR (mes IN (4, 6, 9, 11) AND dia <= 30)
          OR (mes = 2 AND dia <= 29)
        )
      )
    )
) ENGINE=InnoDB;

-- ============================================================================
-- 6. TIPOS DE TARJETAS DINAMICAS
-- Son componentes de presentación. El administrador escribe el contenido.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tipos_tarjeta (
  tipo_tarjeta_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo          VARCHAR(40) NOT NULL,
  nombre          VARCHAR(100) NOT NULL,
  descripcion     VARCHAR(255) NULL,
  activo          BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (tipo_tarjeta_id),
  UNIQUE KEY uq_tipos_tarjeta_codigo (codigo),
  CONSTRAINT chk_tipos_tarjeta_codigo
    CHECK (CHAR_LENGTH(TRIM(codigo)) > 0),
  CONSTRAINT chk_tipos_tarjeta_nombre
    CHECK (CHAR_LENGTH(TRIM(nombre)) > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 7. TARJETAS ASOCIADAS A CADA EVENTO
-- Cada evento puede tener cero o muchas tarjetas en el orden elegido.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tarjetas_evento (
  tarjeta_id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  evento_id        BIGINT UNSIGNED NOT NULL,
  tipo_tarjeta_id  SMALLINT UNSIGNED NOT NULL,
  media_id         BIGINT UNSIGNED NULL,
  titulo           VARCHAR(180) NOT NULL,
  contenido        TEXT NULL,
  valor_destacado  VARCHAR(60) NULL,
  texto_boton      VARCHAR(100) NULL,
  texto_alternativo VARCHAR(255) NULL,
  orden            SMALLINT UNSIGNED NOT NULL,
  forma            ENUM('rounded', 'capsule', 'oval', 'editorial', 'ellipse', 'leaf', 'pebble', 'petal', 'arch')
                   NOT NULL DEFAULT 'rounded',
  tamano           ENUM('full', '7', '6', '5', '4', '3', '2') NOT NULL DEFAULT 'full',
  color            ENUM('ink', 'azul', 'celeste-soft', 'celeste', 'verde', 'verde-soft', 'gris', 'verde-oliva', 'azul-soft', 'dorado', 'coral', 'turquesa')
                   NOT NULL DEFAULT 'gris',
  etiqueta         VARCHAR(80) NULL,
  icono            VARCHAR(24) NOT NULL DEFAULT 'auto',
  decoracion       VARCHAR(16) NOT NULL DEFAULT 'organica',
  alto             TINYINT UNSIGNED NOT NULL DEFAULT 1,
  alineacion       VARCHAR(12) NOT NULL DEFAULT 'auto',
  motivo           VARCHAR(24) NULL,
  giro             SMALLINT NOT NULL DEFAULT 0,
  escala           TINYINT UNSIGNED NOT NULL DEFAULT 100,
  estilo_widget    VARCHAR(16) NOT NULL DEFAULT 'duotono',
  activo           BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                              ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (tarjeta_id),
  UNIQUE KEY uq_tarjetas_evento_orden (evento_id, orden),
  KEY idx_tarjetas_tipo (tipo_tarjeta_id),
  KEY idx_tarjetas_media (media_id),
  CONSTRAINT fk_tarjetas_evento
    FOREIGN KEY (evento_id) REFERENCES eventos (evento_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_tarjetas_tipo
    FOREIGN KEY (tipo_tarjeta_id) REFERENCES tipos_tarjeta (tipo_tarjeta_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_tarjetas_media
    FOREIGN KEY (media_id) REFERENCES medios (media_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_tarjetas_titulo
    CHECK (CHAR_LENGTH(TRIM(titulo)) > 0),
  CONSTRAINT chk_tarjetas_orden
    CHECK (orden >= 1)
) ENGINE=InnoDB;

-- ============================================================================
-- 8. ELEMENTOS DE UNA TARJETA DE TIPO LISTA
-- Cada elemento es una fila independiente.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tarjeta_lista_items (
  item_id    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tarjeta_id BIGINT UNSIGNED NOT NULL,
  orden      SMALLINT UNSIGNED NOT NULL,
  contenido  TEXT NOT NULL,
  PRIMARY KEY (item_id),
  UNIQUE KEY uq_tarjeta_lista_orden (tarjeta_id, orden),
  CONSTRAINT fk_tarjeta_lista_tarjeta
    FOREIGN KEY (tarjeta_id) REFERENCES tarjetas_evento (tarjeta_id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT chk_tarjeta_lista_orden
    CHECK (orden >= 1),
  CONSTRAINT chk_tarjeta_lista_contenido
    CHECK (CHAR_LENGTH(TRIM(contenido)) > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 9. DATOS INICIALES DE LOS CATALOGOS
-- INSERT IGNORE permite ejecutar nuevamente esta sección sin duplicar códigos.
-- ============================================================================

INSERT IGNORE INTO categorias_evento
  (categoria_id, codigo, nombre, descripcion)
VALUES
  (1, 'EFEMERIDE_MUNDIAL', 'Efeméride mundial', 'Fechas de conmemoración reconocidas internacionalmente.'),
  (2, 'CELEBRACION_NACIONAL', 'Celebración nacional', 'Fechas y celebraciones de ámbito nacional.'),
  (3, 'ACTIVIDAD_CREDIA', 'Actividad CREDIA', 'Actividades organizadas o publicadas por CREDIA.'),
  (4, 'OTRA', 'Otra', 'Otras fechas o actividades del calendario.');

INSERT IGNORE INTO estados_publicacion
  (estado_id, codigo, nombre)
VALUES
  (1, 'BORRADOR', 'Borrador'),
  (2, 'PUBLICADO', 'Publicado'),
  (3, 'ARCHIVADO', 'Archivado');

INSERT IGNORE INTO tipos_tarjeta
  (tipo_tarjeta_id, codigo, nombre, descripcion)
VALUES
  (1, 'TEXTO', 'Texto', 'Tarjeta con título y contenido escrito.'),
  (2, 'IMAGEN', 'Imagen', 'Tarjeta con fotografía, título y contenido opcional.'),
  (3, 'CIFRA', 'Cifra destacada', 'Tarjeta para mostrar un valor o cifra destacada.'),
  (4, 'LISTA', 'Lista', 'Tarjeta que contiene una lista ordenada de elementos.'),
  (5, 'DETALLE', 'Detalle', 'Tarjeta para información complementaria de la actividad.'),
  (6, 'ACCION', 'Acción', 'Tarjeta para destacar una acción o actividad y su texto de botón.');

INSERT IGNORE INTO tipos_tarjeta (codigo,nombre,descripcion)
VALUES ('DECORACION','Widget decorativo','Elemento visual sin contenido informativo.');

INSERT IGNORE INTO roles (rol_id, codigo, nombre)
VALUES
  (1, 'ADMINISTRADOR', 'Administrador'),
  (2, 'EDITOR', 'Editor');

-- ============================================================================
-- 10. CONSULTAS DE REFERENCIA (EJEMPLOS; DESCOMENTAR PARA PROBAR)
-- ============================================================================

-- A) Eventos publicados que corresponden a una fecha del calendario:
-- SET @fecha_consulta = '2027-05-20';
-- SELECT
--   e.evento_id,
--   e.titulo,
--   e.etiqueta,
--   e.descripcion,
--   e.ubicacion,
--   c.nombre AS categoria,
--   e.slug,
--   e.portada_media_id
-- FROM eventos AS e
-- INNER JOIN categorias_evento AS c
--   ON c.categoria_id = e.categoria_id
-- INNER JOIN estados_publicacion AS ep
--   ON ep.estado_id = e.estado_id
-- INNER JOIN evento_fechas AS ef
--   ON ef.evento_id = e.evento_id
-- WHERE ep.codigo = 'PUBLICADO'
--   AND (
--     (ef.tipo_recurrencia = 'UNICA' AND ef.fecha_unica = @fecha_consulta)
--     OR
--     (
--       ef.tipo_recurrencia = 'ANUAL'
--       AND ef.mes = MONTH(@fecha_consulta)
--       AND ef.dia = DAY(@fecha_consulta)
--       AND (ef.anio_inicio IS NULL OR ef.anio_inicio <= YEAR(@fecha_consulta))
--       AND (ef.anio_fin IS NULL OR ef.anio_fin >= YEAR(@fecha_consulta))
--     )
--   )
-- ORDER BY e.titulo;

-- B) Tarjetas activas de un evento, en el orden configurado:
-- SET @evento_id = 1;
-- SELECT
--   te.tarjeta_id,
--   tt.codigo AS tipo_tarjeta,
--   te.titulo,
--   te.contenido,
--   te.valor_destacado,
--   te.texto_boton,
--   te.media_id,
--   te.orden,
--   te.forma,
--   te.tamano,
--   te.color
-- FROM tarjetas_evento AS te
-- INNER JOIN tipos_tarjeta AS tt
--   ON tt.tipo_tarjeta_id = te.tipo_tarjeta_id
-- WHERE te.evento_id = @evento_id
--   AND te.activo = TRUE
-- ORDER BY te.orden;

-- C) Elementos de una tarjeta tipo LISTA:
-- SET @tarjeta_id = 1;
-- SELECT item_id, orden, contenido
-- FROM tarjeta_lista_items
-- WHERE tarjeta_id = @tarjeta_id
-- ORDER BY orden;

-- ============================================================================
-- FIN DEL SCRIPT
-- ============================================================================