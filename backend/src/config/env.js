import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function integer(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(name + ' debe ser un entero entre ' + min + ' y ' + max + '.');
  return value;
}
function bool(name, fallback = false) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw.toLowerCase());
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || '';
if (jwtSecret.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres. Genera una clave aleatoria y configúrala en backend/.env antes de iniciar el backend.');

const trustProxyRaw = process.env.TRUST_PROXY || '0';
const trustProxy = trustProxyRaw === 'true' ? true : (Number.isInteger(Number(trustProxyRaw)) ? Number(trustProxyRaw) : false);

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  host: process.env.HOST || '0.0.0.0',
  port: integer('PORT', 3000, 1, 65535),
  apiPublicUrl: (process.env.API_PUBLIC_URL || 'http://localhost:' + (process.env.PORT || 3000)).replace(/\/$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5500,http://127.0.0.1:5500').split(',').map((v) => v.trim()).filter(Boolean),
  trustProxy,
  db: Object.freeze({
    host: process.env.DB_HOST || 'localhost',
    port: integer('DB_PORT', 3306, 1, 65535),
    name: process.env.DB_NAME || 'credia_calendario',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    connectionLimit: integer('DB_CONNECTION_LIMIT', 10, 1, 100),
    ssl: bool('DB_SSL', false),
    sslRejectUnauthorized: bool('DB_SSL_REJECT_UNAUTHORIZED', true),
    sslCaPath: process.env.DB_SSL_CA ? path.resolve(backendRoot, process.env.DB_SSL_CA) : null
  }),
  jwt: Object.freeze({
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'credia-calendario-api',
    audience: 'credia-calendario-clients'
  }),
  uploadDir: path.resolve(backendRoot, process.env.UPLOAD_DIR || 'uploads'),
  maxUploadBytes: integer('MAX_UPLOAD_MB', 15, 1, 25) * 1024 * 1024,
  cloudinary: Object.freeze({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    enabled: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
  })
});
