import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const allowedRoles = new Set(['ADMINISTRADOR','EDITOR']);

export async function listUsers() {
  const [rows] = await pool.query(
    'SELECT u.usuario_id,u.nombre_completo,u.correo,u.activo,u.creado_en,r.codigo AS rol_codigo,r.nombre AS rol_nombre ' +
    'FROM usuarios u LEFT JOIN usuario_roles ur ON ur.usuario_id=u.usuario_id LEFT JOIN roles r ON r.rol_id=ur.rol_id ORDER BY u.nombre_completo,u.usuario_id'
  );
  const users = new Map();
  for (const row of rows) {
    const { rol_codigo, rol_nombre, ...user } = row;
    const key = String(user.usuario_id);
    if (!users.has(key)) users.set(key, { ...user, roles: [] });
    if (rol_codigo) users.get(key).roles.push({ codigo: rol_codigo, nombre: rol_nombre });
  }
  return [...users.values()];
}

export async function createUser(input) {
  const name = typeof input?.nombre_completo === 'string' ? input.nombre_completo.trim() : '';
  const email = typeof input?.correo === 'string' ? input.correo.trim().toLowerCase() : '';
  const password = input?.password;
  const role = input?.rol;
  if (!name || name.length > 150 || email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail('Introduce un nombre y un correo válidos.');
  if (typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) throw fail('La contraseña debe tener al menos 12 caracteres y como máximo 72 bytes UTF-8.');
  if (!allowedRoles.has(role)) throw fail('Selecciona un rol válido.');
  const hash = await bcrypt.hash(password, 12);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [roles] = await conn.execute('SELECT rol_id FROM roles WHERE codigo=?', [role]);
    if (!roles.length) throw fail('El rol seleccionado no está configurado.');
    const [result] = await conn.execute('INSERT INTO usuarios (nombre_completo,correo,password_hash,activo) VALUES (?,?,?,1)', [name,email,hash]);
    await conn.execute('INSERT INTO usuario_roles (usuario_id,rol_id) VALUES (?,?)', [result.insertId,roles[0].rol_id]);
    await conn.commit();
    return { usuario_id: result.insertId, nombre_completo: name, correo: email, activo: true, rol: role };
  } catch (error) {
    await conn.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw fail('Ya existe una cuenta con ese correo.',409);
    throw error;
  } finally { conn.release(); }
}

// Las cuentas administrativas se protegen contra desactivaciones desde este panel.
// La actualización condicional impide desactivar una cuenta con rol administrador.
export async function setUserActive(id, active, actorId) {
  if (!Number.isSafeInteger(id) || id < 1 || typeof active !== 'boolean') throw fail('Usuario o estado inválido.');
  if (String(id) === String(actorId)) throw fail('No puedes modificar el estado de tu propia cuenta.');
  const [users] = await pool.execute('SELECT usuario_id FROM usuarios WHERE usuario_id=?', [id]);
  if (!users.length) throw fail('La cuenta no existe.',404);
  if (!active) {
    const [admins] = await pool.execute("SELECT ur.usuario_id FROM usuario_roles ur JOIN roles r ON r.rol_id=ur.rol_id WHERE ur.usuario_id=? AND r.codigo='ADMINISTRADOR'",[id]);
    if (admins.length) throw fail('Las cuentas administradoras están protegidas contra desactivación desde el panel.',403);
  }
  await pool.execute('UPDATE usuarios SET activo=? WHERE usuario_id=?' + (active ? '' : " AND NOT EXISTS (SELECT 1 FROM usuario_roles ur JOIN roles r ON r.rol_id=ur.rol_id WHERE ur.usuario_id=usuarios.usuario_id AND r.codigo='ADMINISTRADOR')"), [active ? 1 : 0,id]);
  return { usuario_id: id, activo: active };
}
