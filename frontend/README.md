# Frontend - CREDIA Calendario

Frontend estático basado en los diseños de Stitch, conectado a la API Node.js.

## Páginas
- \`index.html\`: entrada al calendario público.
- \`credia_calendario_ambiental/code.html\`: calendario público por mes y fecha.
- \`credia_d_a_mundial_de_la_biodiversidad/code.html\`: detalle dinámico de la actividad seleccionada.
- \`credia_login/code.html\`: inicio de sesión administrativo.
- \`credia_admin/code.html\`: listado y administración de eventos.
- \`credia_crear_evento/code.html\`: editor de eventos y tarjetas personalizables.

Las pantallas antiguas de inicio y escritorio redirigen al calendario. Ya no se utilizan fichas de especies ni contenido de lecturas breves.

## Configurar la API

Edita \`config.js\`:

\`\`\`js
window.CREDIA_CONFIG = Object.freeze({
  API_BASE_URL: 'http://localhost:3000'
});
\`\`\`

Para hosting, sustituye esa URL por el dominio público de la API.

## Ejecutar localmente

- Arranca primero el backend en \`http://localhost:3000\`.
- Sirve esta carpeta con VS Code Live Server, recomendado en \`http://127.0.0.1:5500\`.
- Abre \`http://127.0.0.1:5500/index.html\`.

No abras las páginas haciendo doble clic en los HTML (\`file://\`): usa un servidor estático local para que el navegador aplique correctamente las solicitudes HTTP y CORS.
