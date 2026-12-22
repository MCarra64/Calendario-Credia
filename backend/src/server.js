import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from './config/env.js';
import { pool, checkDatabaseConnection } from './config/database.js';
import { authenticate, requireRoles } from './middleware/auth.js';
import { saveEvent, getEventById, listAdminEvents, listPublicCalendar, getCatalogs, updatePublication, mediaUrl, ensureCardPresentationSchema } from './services/events.js';

import { listUsers, createUser, setUserActive } from './services/users.js';

const cloudinaryEnabled = env.cloudinary.enabled;
if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true
  });
}

const app = express();
app.disable('x-powered-by');
if (env.trustProxy) app.set('trust proxy', env.trustProxy);
await fs.mkdir(env.uploadDir, { recursive: true });
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({
  origin(origin, callback) { if (!origin || env.corsOrigins.includes(origin)) return callback(null, true); return callback(null, false); },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400
}));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(env.uploadDir, { fallthrough: false, maxAge: env.isProduction ? '7d' : 0, immutable: env.isProduction, dotfiles: 'deny', index: false }));

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false });

app.get('/', (_req, res) => res.json({ service: 'CREDIA Calendario API', version: '1.0.0' }));
app.get('/api/health', asyncRoute(async (_req, res) => { await checkDatabaseConnection(); res.json({ status: 'ok', database: 'connected', service: 'credia-calendario-api' }); }));

app.post('/api/auth/login', loginLimiter, asyncRoute(async (req, res) => {
  const email = String(req.body?.correo || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) return res.status(400).json({ error: 'Introduce un correo y una contraseña válidos.' });
  const [rows] = await pool.execute('SELECT usuario_id,nombre_completo,correo,password_hash,activo FROM usuarios WHERE correo=? LIMIT 1', [email]);
  const user = rows[0];
  if (!user || !user.activo || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  const [roles] = await pool.execute('SELECT r.codigo,r.nombre FROM roles r JOIN usuario_roles ur ON ur.rol_id=r.rol_id WHERE ur.usuario_id=? ORDER BY r.rol_id', [user.usuario_id]);
  if (!roles.length) return res.status(403).json({ error: 'La cuenta no tiene un rol asignado.' });
  const token = jwt.sign({ sub: String(user.usuario_id) }, env.jwt.secret, { expiresIn: env.jwt.expiresIn, issuer: env.jwt.issuer, audience: env.jwt.audience, algorithm: 'HS256' });
  res.json({ token, token_type: 'Bearer', expires_in: env.jwt.expiresIn, usuario: { usuario_id: user.usuario_id, nombre_completo: user.nombre_completo, correo: user.correo, roles } });
}));
app.get('/api/auth/me', authenticate, (req, res) => res.json({ usuario: req.user }));

app.get('/api/public/categories', asyncRoute(async (_req, res) => {
  const [rows] = await pool.query('SELECT categoria_id,codigo,nombre FROM categorias_evento WHERE activo=1 ORDER BY nombre');
  res.json({ data: rows });
}));
app.get('/api/public/calendar', asyncRoute(async (req, res) => {
  const month = String(req.query.month || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'Usa el formato month=YYYY-MM.' });
  const data = await listPublicCalendar(month);
  res.json({ month, total: data.length, data });
}));
app.get('/api/public/events/:slug', asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT evento_id FROM eventos WHERE slug=? LIMIT 1', [req.params.slug]);
  if (!rows.length) return res.status(404).json({ error: 'El evento no existe.' });
  res.json({ data: await getEventById(rows[0].evento_id, false) });
}));

app.use('/api/admin', authenticate, requireRoles('ADMINISTRADOR', 'EDITOR'));
app.get('/api/admin/catalogs', asyncRoute(async (_req, res) => res.json({ data: await getCatalogs() })));
app.get('/api/admin/events', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '20', 10)));
  const search = String(req.query.search || '').slice(0, 100);
  const estado = ['BORRADOR', 'PUBLICADO', 'ARCHIVADO'].includes(req.query.estado) ? req.query.estado : '';
  const categoria = /^\d{1,5}$/.test(String(req.query.categoria || '')) ? Number(req.query.categoria) : '';
  const desde = String(req.query.desde || '');
  const hasta = String(req.query.hasta || '');
  const orden = String(req.query.orden || '');
  res.json(await listAdminEvents({ page, limit, search, estado, categoria, desde, hasta, orden }));
}));
app.get('/api/admin/users', requireRoles('ADMINISTRADOR'), asyncRoute(async (_req,res) => {
  res.json({ data: await listUsers() });
}));
app.post('/api/admin/users', requireRoles('ADMINISTRADOR'), asyncRoute(async (req,res) => {
  res.status(201).json({ data: await createUser(req.body) });
}));
app.patch('/api/admin/users/:id', requireRoles('ADMINISTRADOR'), asyncRoute(async (req,res) => {
  res.json({ data: await setUserActive(Number(req.params.id),req.body?.activo,req.user.usuario_id) });
}));
app.post('/api/admin/events', asyncRoute(async (req, res) => {
  const data = await saveEvent(req.body, req.user.usuario_id);
  res.status(201).json({ data });
}));
app.get('/api/admin/events/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Identificador inválido.' });
  res.json({ data: await getEventById(id, true) });
}));
app.patch('/api/admin/events/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Identificador inválido.' });
  const current = await getEventById(id, true);
  const input = { ...current, ...req.body, fechas: req.body.fechas ?? current.fechas };
  if (req.body.tarjetas === undefined) delete input.tarjetas;
  const data = await saveEvent(input, req.user.usuario_id, id);
  res.json({ data });
}));
app.patch('/api/admin/events/:id/publication', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.estado_codigo;
  if (!Number.isSafeInteger(id) || id < 1 || !['BORRADOR', 'PUBLICADO', 'ARCHIVADO'].includes(status)) return res.status(400).json({ error: 'Identificador o estado de publicación inválido.' });
  res.json({ data: await updatePublication(id, status, req.user.usuario_id) });
}));
app.delete('/api/admin/events/:id', asyncRoute(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Identificador inválido.' });
  res.json({ message: 'Evento archivado.', data: await updatePublication(id, 'ARCHIVADO', req.user.usuario_id) });
}));

const extensions = new Map([['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp'], ['image/avif', '.avif']]);
const storage = cloudinaryEnabled ? multer.memoryStorage() : multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, env.uploadDir),
  filename: (_req, file, callback) => callback(null, crypto.randomUUID() + (extensions.get(file.mimetype) || '.img'))
});
const upload = multer({
  storage, limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!extensions.has(file.mimetype)) return callback(Object.assign(new Error('Formato no permitido. Usa JPG, PNG, WEBP o AVIF.'), { status: 400 }));
    callback(null, true);
  }
});
app.post('/api/admin/media', upload.single('archivo'), asyncRoute(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Selecciona una imagen.' });
  let uploadedAsset = null;
  let localPath = null;
  try {
    const name = path.basename(req.file.originalname).slice(0, 255);
    let route;
    let width = null;
    let height = null;

    if (cloudinaryEnabled) {
      uploadedAsset = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'credia-calendario', resource_type: 'image' },
          (error, result) => error ? reject(error) : resolve(result)
        );
        stream.end(req.file.buffer);
      });
      route = uploadedAsset.secure_url;
      width = uploadedAsset.width || null;
      height = uploadedAsset.height || null;
    } else {
      route = 'uploads/' + req.file.filename;
      localPath = req.file.path;
    }

    const [result] = await pool.execute(
      'INSERT INTO medios (nombre_original,ruta_archivo,tipo_mime,tamanio_bytes,ancho_px,alto_px,subido_por) VALUES (?,?,?,?,?,?,?)',
      [name, route, req.file.mimetype, req.file.size, width, height, req.user.usuario_id]
    );
    res.status(201).json({
      data: {
        media_id: result.insertId,
        nombre_original: name,
        url: mediaUrl(route),
        tipo_mime: req.file.mimetype,
        tamanio_bytes: req.file.size,
        ancho_px: width,
        alto_px: height
      }
    });
  } catch (error) {
    if (uploadedAsset?.public_id) {
      await cloudinary.uploader.destroy(uploadedAsset.public_id).catch(() => { });
    }
    if (localPath) await fs.unlink(localPath).catch(() => { });
    throw error;
  }
}));

app.use((req, res) => res.status(404).json({ error: 'Recurso no encontrado.' }));
app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  if (error instanceof multer.MulterError) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera el límite permitido de ' + Math.round(env.maxUploadBytes / 1024 / 1024) + ' MB.' : error.message });
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un registro con esos datos.' });
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error('[CREDIA API]', error);
  res.status(status).json({ error: status >= 500 && env.isProduction ? 'Ocurrió un error interno.' : error.message });
});

let server;
async function start() {
  if (env.isProduction && !cloudinaryEnabled) throw new Error('Configura CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en el hosting.');
  await checkDatabaseConnection();
  await ensureCardPresentationSchema();
  server = app.listen(env.port, env.host, () => {
    console.log('[CREDIA API] Escuchando en ' + env.host + ':' + env.port);
    console.log('[CREDIA API] MySQL: ' + env.db.host + ':' + env.db.port + '/' + env.db.name);
    console.log('[CREDIA API] Entorno: ' + env.nodeEnv);
  });
}
async function shutdown(signal) {
  console.log('[CREDIA API] Recibido ' + signal + '. Cerrando conexiones...');
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
start().catch(async (error) => {
  console.error('[CREDIA API] No se pudo iniciar:', error.message);
  await pool.end().catch(() => { });
  process.exit(1);
});
