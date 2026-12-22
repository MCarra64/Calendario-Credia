# CREDIA - Calendario Ambiental

Aplicación para consultar y administrar únicamente las fechas y actividades del calendario ambiental de CREDIA.

## Estructura
- \`frontend/\`: calendario público, detalle de actividad, acceso administrativo y editor, basados en los diseños de Stitch.
- \`backend/\`: API REST Node.js/Express.
- \`database/credia_calendario_3fn.sql\`: esquema MySQL normalizado en 3FN.

## Prueba local
1. Comprueba que MySQL Workbench tenga creada la base \`credia_calendario\`.
2. Configura \`backend/.env\` tomando \`backend/.env.example\` como referencia.
3. Desde \`backend/\`, ejecuta \`npm install\`, \`npm run admin:create\` y \`npm run dev\`.
4. Abre \`frontend/index.html\` con VS Code Live Server, idealmente en el puerto 5500.
5. La URL del backend se cambia en \`frontend/config.js\`. La conexión MySQL se cambia en \`backend/.env\`.

Consulta \`backend/README.md\` para las instrucciones detalladas y la configuración de hosting.

**Seguridad:** no subas archivos \`.env\`, contraseñas, tokens ni claves JWT al repositorio.

## Tarjetas editoriales
La vista pública y la vista previa usan el mismo catálogo y renderer (`frontend/shared/event-cards.js`) y los mismos estilos (`frontend/shared/components/cards.css`). Cada tarjeta conserva el ancho seleccionado (12/12, 7/12, 6/12 o 5/12) incluso si está sola, tanto en móvil como en escritorio. Las tarjetas consecutivas que caben en una fila se muestran juntas sin cambiar el orden.

La API migra automáticamente el esquema de tarjetas existentes al iniciar: amplía el ENUM de colores y añade las columnas opcionales `etiqueta`, `icono` y `decoracion`. Es una migración aditiva, no elimina registros. La cuenta de base de datos necesita permisos ALTER para la primera ejecución; si el proveedor no los permite, un administrador de la base debe aplicar la ampliación antes de iniciar la API.
