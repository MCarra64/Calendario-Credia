import 'dotenv/config';
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/database.js';

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); });
  });
}
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') return reject(new Error('Ejecuta el comando desde una terminal interactiva.'));
    let value = '';
    const oldRaw = stdin.isRaw;
    process.stdout.write(question);
    readline.emitKeypressEvents(stdin);
    const cleanup = () => {
      stdin.off('keypress', onKey);
      stdin.setRawMode(Boolean(oldRaw));
      stdin.pause();
      process.stdout.write('\n');
    };
    const onKey = (char, key = {}) => {
      if (key.ctrl && key.name === 'c') { cleanup(); reject(new Error('Operación cancelada.')); }
      else if (key.name === 'return' || key.name === 'enter') { cleanup(); resolve(value); }
      else if (key.name === 'backspace') value = value.slice(0, -1);
      else if (!key.ctrl && !key.meta && char) value += char;
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('keypress', onKey);
  });
}
async function main() {
  const name = await ask('Nombre completo del administrador: ');
  const email = (await ask('Correo del administrador: ')).toLowerCase();
  const password = await askHidden('Contraseña (mínimo 12 caracteres; no se mostrará): ');
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 12) throw new Error('Nombre, correo o contraseña no cumplen los requisitos.');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const hash = await bcrypt.hash(password, 12);
    const [user] = await connection.execute('INSERT INTO usuarios (nombre_completo,correo,password_hash,activo) VALUES (?,?,?,1)', [name, email, hash]);
    const [roles] = await connection.execute("SELECT rol_id FROM roles WHERE codigo='ADMINISTRADOR' LIMIT 1");
    if (!roles.length) throw new Error('Importa primero el script SQL de CREDIA.');
    await connection.execute('INSERT INTO usuario_roles (usuario_id,rol_id) VALUES (?,?)', [user.insertId, roles[0].rol_id]);
    await connection.commit();
    console.log('Administrador creado. ID: ' + user.insertId);
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
main().catch((error) => { console.error('No se pudo crear el administrador:', error.message); process.exitCode = 1; }).finally(() => pool.end());
