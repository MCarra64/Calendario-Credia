-- Actualiza la paleta de color de las portadas de eventos existentes.
-- Ejecutar una sola vez en la base de datos credia_calendario.
ALTER TABLE eventos
  MODIFY COLUMN tema_portada ENUM(
    'ink',
    'azul',
    'celeste',
    'verde',
    'verde-oliva',
    'gris',
    'blanco',
    'azul-acciones'
  ) NOT NULL DEFAULT 'ink';
