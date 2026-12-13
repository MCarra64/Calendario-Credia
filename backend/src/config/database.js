import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { env } from './env.js';

const ssl = env.db.ssl ? {
  rejectUnauthorized: env.db.sslRejectUnauthorized,
  ...(env.db.sslCaPath ? { ca: fs.readFileSync(env.db.sslCaPath, 'utf8') } : {})
} : undefined;

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.name,
  user: env.db.user,
  password: env.db.password,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  enableKeepAlive: true,
  charset: 'utf8mb4',
  timezone: 'Z',
  ...(ssl ? { ssl } : {})
});

export async function checkDatabaseConnection() {
  const connection = await pool.getConnection();
  try { await connection.query('SELECT 1 AS ok'); }
  finally { connection.release(); }
}
