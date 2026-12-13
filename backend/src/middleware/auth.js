import jwt from 'jsonwebtoken';
import { pool } from '../config/database.js';
import { env } from '../config/env.js';

export async function authenticate(req, res, next) {
  try {
    const parts = String(req.headers.authorization || '').split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'Debes iniciar sesión.' });
    const payload = jwt.verify(parts[1], env.jwt.secret, {
      issuer: env.jwt.issuer, audience: env.jwt.audience, algorithms: ['HS256']
    });
    const [rows] = await pool.execute(
      'SELECT u.usuario_id,u.nombre_completo,u.correo,r.codigo AS rol_codigo,r.nombre AS rol_nombre ' +
      'FROM usuarios u LEFT JOIN usuario_roles ur ON ur.usuario_id=u.usuario_id ' +
      'LEFT JOIN roles r ON r.rol_id=ur.rol_id WHERE u.usuario_id=? AND u.activo=1',
      [payload.sub]
    );
    if (!rows.length) return res.status(401).json({ error: 'La cuenta no está activa.' });
    req.user = {
      usuario_id: rows[0].usuario_id,
      nombre_completo: rows[0].nombre_completo,
      correo: rows[0].correo,
      roles: rows.filter((r) => r.rol_codigo).map((r) => ({ codigo: r.rol_codigo, nombre: r.rol_nombre }))
    };
    next();
  } catch {
    res.status(401).json({ error: 'La sesión no es válida o ha expirado.' });
  }
}

export function requireRoles(...allowed) {
  return (req, res, next) => {
    if (!req.user || !req.user.roles.some((role) => allowed.includes(role.codigo))) {
      return res.status(403).json({ error: 'No tienes permisos para esta operación.' });
    }
    next();
  };
}
