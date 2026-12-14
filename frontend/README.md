# Frontend - CREDIA Calendario

Frontend estático basado en los diseños de Stitch y conectado a la API Node.js.

## Páginas

Los archivos HTML de las pantallas públicas y administrativas se mantienen directamente en esta carpeta:

- `index.html`: portada principal de CREDIA. Es la referencia visual para la identidad y los elementos comunes del sitio.
- `calendario.html`: calendario ambiental público.
- `detalle-actividad.html`: detalle dinámico de una actividad y sus tarjetas personalizables.
- `login.html`: acceso administrativo.
- `administracion.html`: panel de administración.
- `crear-actividad.html`: creación y edición de actividades.

Los recursos compartidos permanecen en `shared/`; la configuración de la API está en `config.js`. No se mantienen páginas duplicadas de inicio ni redirecciones antiguas.

## Configurar la API

Edita `config.js`:

```js
window.CREDIA_CONFIG = Object.freeze({
  API_BASE_URL: 'http://localhost:3000'
});
```

Para hosting, sustituye esa URL por el dominio público de la API.

## Ejecutar localmente

- Arranca primero el backend en `http://localhost:3000`.
- Sirve esta carpeta con VS Code Live Server, recomendado en `http://127.0.0.1:5500`.
- Abre `http://127.0.0.1:5500/index.html`.

No abras las páginas haciendo doble clic en los HTML (`file://`): usa un servidor estático local para que el navegador aplique correctamente las solicitudes HTTP y CORS.
