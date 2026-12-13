# Backend - CREDIA Calendario

API REST para administrar únicamente fechas, celebraciones, actividades y tarjetas dinámicas personalizables. No incluye especies, lecturas breves ni módulos educativos.

## Requisitos
- Node.js 22 o superior.
- MySQL 8.0.16 o superior.
- Base credia_calendario creada con database/credia_calendario_3fn.sql.

## Instalación local (Windows / PowerShell)
Desde la carpeta backend:
1. Copia .env.example a .env.
2. Edita backend/.env con tus credenciales MySQL locales.
3. Instala las dependencias y arranca la API:

    npm install
    npm run admin:create
    npm run dev

Ejemplo de conexión local:
    DB_HOST=localhost
    DB_PORT=3306
    DB_NAME=credia_calendario
    DB_USER=root
    DB_PASSWORD=TU_PASSWORD_LOCAL
    DB_SSL=false

Comprueba la API en http://localhost:3000/api/health.

## Cambiar de localhost a un hosting
No modifiques archivos JavaScript. Cambia las variables del entorno del servidor por los valores de tu proveedor:

    NODE_ENV=production
    HOST=0.0.0.0
    PORT=3000
    API_PUBLIC_URL=https://api.tu-dominio.com
    CORS_ORIGINS=https://tu-dominio.com,https://www.tu-dominio.com
    DB_HOST=HOST_MYSQL_DEL_PROVEEDOR
    DB_PORT=3306
    DB_NAME=BASE_DE_DATOS_DEL_PROVEEDOR
    DB_USER=USUARIO_MYSQL_DEL_PROVEEDOR
    DB_PASSWORD=CONTRASENA_MYSQL_DEL_PROVEEDOR
    DB_SSL=true
    DB_SSL_REJECT_UNAUTHORIZED=true
    JWT_SECRET=SECRETO_ALEATORIO_LARGO_Y_UNICO
    UPLOAD_DIR=uploads
    TRUST_PROXY=1

Usa los datos exactos del proveedor; no utilices root en producción. Si entrega certificado CA, configura DB_SSL_CA. API_PUBLIC_URL es la URL pública de la API y genera los enlaces absolutos a las imágenes cuando frontend y backend usan dominios distintos. Nunca subas .env.

## Endpoints
Públicos:
- GET /api/health
- GET /api/public/calendar?month=YYYY-MM
- GET /api/public/events/:slug
- GET /api/public/categories

Autenticación:
- POST /api/auth/login
- GET /api/auth/me
- Las rutas privadas requieren Authorization: Bearer <token>.

Administración (ADMINISTRADOR o EDITOR):
- GET /api/admin/catalogs
- GET /api/admin/events?page=1&limit=20&search=&estado=
- POST /api/admin/events
- GET /api/admin/events/:id
- PATCH /api/admin/events/:id
- PATCH /api/admin/events/:id/publication
- DELETE /api/admin/events/:id (archiva el evento)
- POST /api/admin/media (multipart/form-data, campo archivo)

## Ejemplo de evento
Envía categoria_id, titulo, fechas y tarjetas. Cada tarjeta usa un tipo del catálogo, título, orden y presentación. Una tarjeta LISTA incluye items con orden y contenido. Para una fecha anual utiliza tipo_recurrencia=ANUAL, mes y dia.

## Comprobaciones
    npm run check
    npm test

El backend valida la conexión MySQL antes de empezar a escuchar.
