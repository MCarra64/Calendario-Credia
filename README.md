# CREDIA - Calendario Ambiental

Aplicación para consultar y administrar las fechas y actividades del calendario ambiental de CREDIA.

## Componentes
- **frontend/**: pantallas de referencia generadas con Google Stitch.
- **backend/**: API REST Node.js/Express.
- **database/credia_calendario_3fn.sql**: esquema MySQL normalizado en 3FN.

## Iniciar backend local
Consulta **backend/README.md**. La configuración de base de datos se gestiona con variables de entorno en **backend/.env**. Para tu equipo local usa **localhost:3306**; para hosting cambia **DB_HOST**, **DB_PORT**, **DB_NAME**, **DB_USER**, **DB_PASSWORD** y los ajustes SSL en el entorno del servidor.

No subas archivos .env, contraseñas ni claves JWT al repositorio.
