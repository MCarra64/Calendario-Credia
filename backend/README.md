# Backend - CREDIA Calendario

API REST para administrar únicamente fechas, celebraciones, actividades y tarjetas dinámicas personalizables. No incluye especies, lecturas breves ni módulos educativos.

## Requisitos
- Node.js 22 o superior.
- MySQL 8.0.16 o superior o TiDB Cloud.
- Cuenta de Cloudinary para almacenar imágenes en producción.
- La base \`credia_calendario\` creada con \`database/credia_calendario_3fn.sql\`.

## Preparación local (Windows / PowerShell)

1. Abre MySQL Workbench y comprueba que la base \`credia_calendario\` y sus tablas estén creadas.
2. Desde la carpeta \`backend\`, copia \`.env.example\` a un archivo llamado \`.env\`.
3. Edita \`.env\` con la contraseña del usuario MySQL de tu computadora y genera un \`JWT_SECRET\` aleatorio de al menos 32 caracteres.
4. En una terminal dentro de \`backend\`, ejecuta:

\`\`\`powershell
npm install
npm run admin:create
npm run dev
\`\`\`

El comando \`admin:create\` solicita nombre, correo y contraseña de la primera cuenta administradora. La contraseña se guarda como hash.

Configuración local habitual:

\`\`\`env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=credia_calendario
DB_USER=root
DB_PASSWORD=TU_PASSWORD_LOCAL
DB_SSL=false
\`\`\`

Comprueba la API en \`http://localhost:3000/api/health\`. Debe responder con \`status: ok\` y \`database: connected\`.

## Iniciar el frontend

El frontend es HTML, CSS y JavaScript estático, basado en las pantallas de Stitch.

1. Abre la carpeta del repositorio en Visual Studio Code.
2. Inicia VS Code Live Server desde \`frontend/index.html\` (puerto recomendado: 5500).
3. Abre \`http://127.0.0.1:5500/frontend/index.html\`.

La URL de la API se configura en un único archivo: \`frontend/config.js\`. Para desarrollo debe apuntar a \`http://localhost:3000\`.

El backend permite por defecto los orígenes \`localhost:5500\`, \`127.0.0.1:5500\`, \`localhost:5173\` y \`127.0.0.1:5173\`. Si usas otro puerto, añádelo a \`CORS_ORIGINS\` en \`.env\` y reinicia el backend.

Acceso administrativo: selecciona **Administración** en el calendario o abre \`/frontend/credia_login/code.html\`. Inicia sesión con la cuenta creada mediante \`npm run admin:create\`.

## Pasar de localhost a un hosting

Configura las variables de entorno del servidor con los datos facilitados por el hosting:

```env
NODE_ENV=production
HOST=0.0.0.0
PORT=10000
API_PUBLIC_URL=https://TU-API.onrender.com
CORS_ORIGINS=https://TU-FRONTEND.onrender.com
DB_HOST=gateway01.us-east-1.prod.aws.tidbcloud.com
DB_PORT=4000
DB_NAME=credia_calendario
DB_USER=2YtuMmdWbyeErV3.root
DB_PASSWORD=TU_PASSWORD_DE_TIDB
DB_SSL=true
DB_SSL_REJECT_UNAUTHORIZED=true
JWT_SECRET=SECRETO_ALEATORIO_LARGO_Y_UNICO
CLOUDINARY_CLOUD_NAME=TU_CLOUD_NAME
CLOUDINARY_API_KEY=TU_API_KEY
CLOUDINARY_API_SECRET=TU_API_SECRET
MAX_UPLOAD_MB=15
TRUST_PROXY=1
```

En producción, configura las tres variables `CLOUDINARY_*` con los valores de tu panel de Cloudinary. Las imágenes se suben a Cloudinary y TiDB conserva sus URL y metadatos; el disco local solo se utiliza durante el desarrollo cuando Cloudinary no está configurado. No subas secretos a GitHub.

En `frontend/config.js`, cambia `API_BASE_URL` por la URL pública del backend. Render asigna el puerto automáticamente, por lo que no es necesario definir `PORT` manualmente en sus variables de entorno. Utiliza los valores exactos del proveedor; nunca uses `root` en producción. Si TiDB entrega un certificado CA, configura `DB_SSL_CA`. No subas `.env`, contraseñas ni secretos a GitHub.

## Endpoints

Públicos:
- \`GET /api/health\`
- \`GET /api/public/calendar?month=YYYY-MM\`
- \`GET /api/public/events/:slug\`
- \`GET /api/public/categories\`

Autenticación:
- \`POST /api/auth/login\`
- \`GET /api/auth/me\`
- Las rutas privadas requieren \`Authorization: Bearer <token>\`.

Administración (ADMINISTRADOR o EDITOR):
- \`GET /api/admin/catalogs\`
- \`GET /api/admin/events?page=1&limit=20&search=&estado=\`
- \`POST /api/admin/events\`
- \`GET /api/admin/events/:id\`
- \`PATCH /api/admin/events/:id\`
- \`PATCH /api/admin/events/:id/publication\`
- \`DELETE /api/admin/events/:id\` (archiva)
- \`POST /api/admin/media\` (multipart/form-data, campo \`archivo\`)

## Comprobaciones

\`\`\`powershell
npm run check
npm test
\`\`\`

El backend comprueba la conexión MySQL antes de empezar a escuchar.
