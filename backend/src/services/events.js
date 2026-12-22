import { pool } from '../config/database.js';
import { env } from '../config/env.js';
import { slugify } from '../lib/slug.js';

const cardTypes = new Set(['TEXTO', 'IMAGEN', 'CIFRA', 'LISTA', 'DETALLE', 'ACCION', 'DECORACION']);
const shapes = new Set(['rounded', 'capsule', 'oval', 'editorial', 'ellipse', 'leaf', 'pebble', 'petal', 'arch']);
const sizes = new Set(['full', '7', '6', '5']);
const widgetSizes = new Set([...sizes,'4','3','2']);
const colors = new Set(['ink', 'azul', 'celeste-soft', 'celeste', 'verde', 'verde-soft', 'gris', 'verde-oliva', 'azul-soft']);
const widgetColors = new Set([...colors,'dorado','coral','turquesa']);
const widgetStyles = new Set(['duotono','solido','contorno']);
const widgetMotifs = new Map([['sun','Sol'],['leaves','Hojas'],['bird','Tucán'],['butterfly','Mariposa'],['flower','Flor'],['tree','Árbol'],['wave','Olas'],['mountain','Montañas'],['moon','Luna']]);
const cardIcons = new Set(['auto','none','bulb','leaf','drop','tree','bird','sun','moon','info','check','list']);
const cardAlignments = new Set(['auto','izquierda','derecha']);
const cardDecorations = new Set(['organica','minimal','waves','none']);

// Migración aditiva e idempotente: conserva los valores ENUM existentes.
export async function ensureCardPresentationSchema() {
  const [columns] = await pool.query("SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tarjetas_evento'");
  const types = new Map(columns.map(column => [column.name,column.type]));
  if (!types.has('color')) throw new Error('No se encontró la tabla tarjetas_evento. Importa el esquema inicial.');
  if (!['verde-oliva','azul-soft','dorado','coral','turquesa'].every(value=>types.get('color').includes("'"+value+"'"))) {
    await pool.query("ALTER TABLE tarjetas_evento MODIFY COLUMN color ENUM('ink','azul','celeste-soft','celeste','verde','verde-soft','gris','verde-oliva','azul-soft','dorado','coral','turquesa') NOT NULL DEFAULT 'gris'");
  }
  if (!['ellipse','leaf','pebble','petal','arch'].every(value=>types.get('forma')?.includes("'"+value+"'"))) {
    await pool.query("ALTER TABLE tarjetas_evento MODIFY COLUMN forma ENUM('rounded','capsule','oval','editorial','ellipse','leaf','pebble','petal','arch') NOT NULL DEFAULT 'rounded'");
  }
  if (!['4','3','2'].every(value=>types.get('tamano')?.includes("'"+value+"'"))) {
    await pool.query("ALTER TABLE tarjetas_evento MODIFY COLUMN tamano ENUM('full','7','6','5','4','3','2') NOT NULL DEFAULT 'full'");
  }
  for (const [name,definition] of [
    ['etiqueta','VARCHAR(80) NULL'],
    ['icono',"VARCHAR(24) NOT NULL DEFAULT 'auto'"],
    ['decoracion',"VARCHAR(16) NOT NULL DEFAULT 'organica'"],
    ['alto','TINYINT UNSIGNED NOT NULL DEFAULT 1'],
    ['alineacion',"VARCHAR(12) NOT NULL DEFAULT 'auto'"],
    ['motivo','VARCHAR(24) NULL'],
    ['giro','SMALLINT NOT NULL DEFAULT 0'],
    ['escala','TINYINT UNSIGNED NOT NULL DEFAULT 100'],
    ['estilo_widget',"VARCHAR(16) NOT NULL DEFAULT 'duotono'"]
  ]) {
    if (!types.has(name)) {
      try { await pool.query('ALTER TABLE tarjetas_evento ADD COLUMN ' + name + ' ' + definition); }
      catch (error) { if (error.code !== 'ER_DUP_FIELDNAME') throw error; }
    }
  }
  await pool.execute("INSERT IGNORE INTO tipos_tarjeta (codigo,nombre,descripcion) VALUES ('DECORACION','Widget decorativo','Elemento visual sin contenido informativo.')");
}
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

export function mediaUrl(route) {
  if (!route) return null;
  const value = String(route);
  if (/^https?:\/\//i.test(value)) return value;
  return env.apiPublicUrl + '/uploads/' + encodeURIComponent(value.split('/').pop());
}

async function catalogId(connection, table, code, column, message) {
  const [rows] = await connection.execute('SELECT ' + column + ' FROM ' + table + ' WHERE codigo=? LIMIT 1', [code]);
  if (!rows.length) throw fail(message);
  return rows[0][column];
}

function validateDates(dates) {
  if (!Array.isArray(dates) || !dates.length) throw fail('Agrega al menos una fecha al evento.');
  for (const date of dates) {
    if (date.tipo_recurrencia === 'UNICA') {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.fecha_unica || '');
      if (!match) throw fail('La fecha única debe tener formato YYYY-MM-DD.');
      const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
      if (d.getUTCFullYear() !== Number(match[1]) || d.getUTCMonth() !== Number(match[2]) - 1 || d.getUTCDate() !== Number(match[3])) throw fail('La fecha única no es válida.');
    } else if (date.tipo_recurrencia === 'ANUAL') {
      const month = Number(date.mes);
      const day = Number(date.dia);
      const max = month >= 1 && month <= 12 ? new Date(Date.UTC(2024, month, 0)).getUTCDate() : 0;
      if (!Number.isInteger(month) || !Number.isInteger(day) || day < 1 || day > max) throw fail('La fecha anual no es válida.');
      if (date.anio_inicio && date.anio_fin && Number(date.anio_fin) < Number(date.anio_inicio)) throw fail('El año final no puede ser anterior al inicial.');
    } else throw fail('Tipo de recurrencia no válido.');
  }
}

async function replaceDates(connection, eventId, dates) {
  validateDates(dates);
  await connection.execute('DELETE FROM evento_fechas WHERE evento_id=?', [eventId]);
  for (const d of dates) {
    if (d.tipo_recurrencia === 'UNICA') {
      await connection.execute("INSERT INTO evento_fechas (evento_id,tipo_recurrencia,fecha_unica) VALUES (?,'UNICA',?)", [eventId, d.fecha_unica]);
    } else {
      await connection.execute("INSERT INTO evento_fechas (evento_id,tipo_recurrencia,mes,dia,anio_inicio,anio_fin) VALUES (?,'ANUAL',?,?,?,?)", [eventId, d.mes, d.dia, d.anio_inicio ?? null, d.anio_fin ?? null]);
    }
  }
}

async function replaceCards(connection, eventId, cards = []) {
  if (!Array.isArray(cards) || cards.length > 100) throw fail('La lista de tarjetas no es válida.');
  await connection.execute('DELETE FROM tarjetas_evento WHERE evento_id=?', [eventId]);
  const orders = new Set();
  for (const card of cards) {
    const type = String(card.tipo || '');
    const order = Number(card.orden);
    const isWidget = type === 'DECORACION';
    if (!cardTypes.has(type) || !shapes.has(card.forma || 'rounded') || !(isWidget?widgetSizes:sizes).has(card.tamano || 'full') || !(isWidget?widgetColors:colors).has(card.color || 'gris')) throw fail('Tipo o presentación de tarjeta no válida.');
    const motif = isWidget ? (card.motivo ?? 'sun') : null;
    const rotation = isWidget ? Number(card.giro ?? 0) : 0;
    const scale = isWidget ? Number(card.escala ?? 100) : 100;
    const widgetStyle = isWidget ? (card.estilo_widget ?? 'duotono') : 'duotono';
    if (isWidget && (!widgetMotifs.has(motif) || !Number.isInteger(rotation) || rotation < -180 || rotation > 180 || !Number.isInteger(scale) || scale < 50 || scale > 100 || !widgetStyles.has(widgetStyle))) throw fail('Motivo, giro, escala o estilo de widget no válido.');
    const title = isWidget ? widgetMotifs.get(motif) : String(card.titulo || '').trim();
    const icon = card.icono || 'auto';
    const decoration = card.decoracion || 'organica';
    const height = Number(card.alto ?? 1);
    const alignment = card.alineacion ?? 'auto';
    if (![1,2,3].includes(height) || !cardAlignments.has(alignment)) throw fail('Altura o alineación de tarjeta no válida.');
    const label = card.etiqueta == null ? null : String(card.etiqueta).trim() || null;
    if (!cardIcons.has(icon) || !cardDecorations.has(decoration) || (label && label.length > 80)) throw fail('Icono, decoración o etiqueta de tarjeta no válidos.');
    if (!title || !Number.isInteger(order) || order < 1 || orders.has(order)) throw fail('Cada tarjeta debe tener título y un orden único positivo.');
    orders.add(order);
    if (type === 'IMAGEN' && !card.media_id) throw fail('La tarjeta IMAGEN requiere media_id.');
    if (type === 'LISTA' && (!Array.isArray(card.items) || !card.items.length)) throw fail('La tarjeta LISTA requiere al menos un elemento.');
    const typeId = await catalogId(connection, 'tipos_tarjeta', type, 'tipo_tarjeta_id', 'El tipo de tarjeta no está registrado.');
    const [insert] = await connection.execute(
      'INSERT INTO tarjetas_evento (evento_id,tipo_tarjeta_id,media_id,titulo,contenido,valor_destacado,texto_boton,texto_alternativo,orden,forma,tamano,color,etiqueta,icono,decoracion,alto,alineacion,motivo,giro,escala,estilo_widget,activo) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [eventId, typeId, isWidget?null:card.media_id ?? null, title, isWidget?null:card.contenido ?? null, isWidget?null:card.valor_destacado ?? null, isWidget?null:card.texto_boton ?? null, isWidget?null:card.texto_alternativo ?? null, order, card.forma || 'rounded', card.tamano || 'full', card.color || 'gris', isWidget?null:label, isWidget?'none':icon, decoration, height, alignment, motif, rotation, scale, widgetStyle, card.activo === false ? 0 : 1]
    );
    if (type === 'LISTA') {
      const itemOrders = new Set();
      for (let i = 0; i < card.items.length; i += 1) {
        const item = card.items[i];
        const itemOrder = Number(item.orden || i + 1);
        if (!String(item.contenido || '').trim() || !Number.isInteger(itemOrder) || itemOrder < 1 || itemOrders.has(itemOrder)) throw fail('Los elementos de una lista requieren contenido y orden único.');
        itemOrders.add(itemOrder);
        await connection.execute('INSERT INTO tarjeta_lista_items (tarjeta_id,orden,contenido) VALUES (?,?,?)', [insert.insertId, itemOrder, String(item.contenido).trim()]);
      }
    }
  }
}

async function uniqueSlug(connection, requested, title, excludeId = null) {
  const base = slugify(requested || title);
  let candidate = base;
  let suffix = 2;
  while (true) {
    const params = excludeId === null ? [candidate] : [candidate, excludeId];
    const sql = excludeId === null
      ? 'SELECT evento_id FROM eventos WHERE slug=? LIMIT 1'
      : 'SELECT evento_id FROM eventos WHERE slug=? AND evento_id<>? LIMIT 1';
    const [rows] = await connection.execute(sql, params);
    if (!rows.length) return candidate;
    candidate = base + '-' + suffix++;
  }
}

export async function getEventById(eventId, includeDrafts = false) {
  const [rows] = await pool.execute(
    'SELECT e.*,c.codigo AS categoria_codigo,c.nombre AS categoria,ep.codigo AS estado_codigo,ep.nombre AS estado,m.ruta_archivo AS portada_ruta ' +
    'FROM eventos e JOIN categorias_evento c ON c.categoria_id=e.categoria_id JOIN estados_publicacion ep ON ep.estado_id=e.estado_id ' +
    'LEFT JOIN medios m ON m.media_id=e.portada_media_id WHERE e.evento_id=? ' + (includeDrafts ? '' : "AND ep.codigo='PUBLICADO'"),
    [eventId]
  );
  if (!rows.length) throw fail('El evento no existe o no está publicado.', 404);
  const event = rows[0];
  event.portada_url = mediaUrl(event.portada_ruta);
  delete event.portada_ruta;
  const [dates] = await pool.execute("SELECT evento_fecha_id,tipo_recurrencia,DATE_FORMAT(fecha_unica,'%Y-%m-%d') AS fecha_unica,mes,dia,anio_inicio,anio_fin FROM evento_fechas WHERE evento_id=? ORDER BY fecha_unica,mes,dia", [eventId]);
  event.fechas = dates;
  const [cards] = await pool.execute(
    'SELECT t.tarjeta_id,tt.codigo AS tipo,t.media_id,m.ruta_archivo AS media_ruta,t.titulo,t.contenido,t.valor_destacado,t.texto_boton,t.texto_alternativo,t.orden,t.forma,t.tamano,t.color,t.etiqueta,t.icono,t.decoracion,t.alto,t.alineacion,t.motivo,t.giro,t.escala,t.estilo_widget,t.activo ' +
    'FROM tarjetas_evento t JOIN tipos_tarjeta tt ON tt.tipo_tarjeta_id=t.tipo_tarjeta_id LEFT JOIN medios m ON m.media_id=t.media_id ' +
    'WHERE t.evento_id=? ' + (includeDrafts ? '' : 'AND t.activo=1') + ' ORDER BY t.orden', [eventId]
  );
  for (const card of cards) {
    card.media_url = mediaUrl(card.media_ruta);
    delete card.media_ruta;
    if (card.tipo === 'LISTA') {
      const [items] = await pool.execute('SELECT item_id,orden,contenido FROM tarjeta_lista_items WHERE tarjeta_id=? ORDER BY orden', [card.tarjeta_id]);
      card.items = items;
    } else card.items = [];
  }
  event.tarjetas = cards;
  return event;
}

// Una fecha aislada equivale a un rango de un día. Las recurrencias anuales
// se comprueban por año para respetar sus límites y los años bisiestos.
export function adminDateFilter(desde = '', hasta = '') {
  if (!desde && !hasta) return { sql: '', params: [] };
  desde ||= hasta;
  hasta ||= desde;
  const valid = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number(value.slice(0,4)) >= 1000 &&
    !Number.isNaN(Date.parse(value + 'T00:00:00Z')) &&
    new Date(value + 'T00:00:00Z').toISOString().slice(0,10) === value;
  if (!valid(desde) || !valid(hasta) || desde > hasta) throw fail('Selecciona un intervalo de fechas válido.');
  const first = Number(desde.slice(0,4)), last = Number(hasta.slice(0,4));
  if (last - first > 10) throw fail('El intervalo no puede abarcar más de 11 años calendario.');
  const annual = [], params = [desde,hasta];
  const md = (v) => Number(v.slice(5).replace('-', ''));
  for (let year = first; year <= last; year++) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    annual.push('((f.anio_inicio IS NULL OR f.anio_inicio<=?) AND (f.anio_fin IS NULL OR f.anio_fin>=?) AND (f.mes*100+f.dia) BETWEEN ? AND ?' + (leap ? '' : ' AND NOT (f.mes=2 AND f.dia=29)') + ')');
    params.push(year, year, year === first ? md(desde) : 101, year === last ? md(hasta) : 1231);
  }
  return { sql: "EXISTS (SELECT 1 FROM evento_fechas f WHERE f.evento_id=e.evento_id AND ((f.tipo_recurrencia='UNICA' AND f.fecha_unica BETWEEN ? AND ?) OR (f.tipo_recurrencia='ANUAL' AND (" + annual.join(' OR ') + '))))', params };
}

export async function listAdminEvents({ page = 1, limit = 20, search = '', estado = '', categoria = '', desde = '', hasta = '', orden = '' }) {
  // TiDB puede rechazar LIMIT/OFFSET como parámetros preparados; se interpolan
  // únicamente enteros normalizados y acotados para evitar inyección SQL.
  const safePage = Math.min(1000000, Math.max(1, Math.trunc(Number(page) || 1)));
  const safeLimit = Math.min(100, Math.max(1, Math.trunc(Number(limit) || 20)));
  const offset = (safePage - 1) * safeLimit;
  const conditions = ['1=1'];
  const params = [];
  if (search) { conditions.push('(e.titulo LIKE ? OR e.etiqueta LIKE ?)'); params.push('%' + search + '%', '%' + search + '%'); }
  if (estado) { conditions.push('ep.codigo=?'); params.push(estado); }
  if (categoria) { conditions.push('e.categoria_id=?'); params.push(categoria); }
  const date = adminDateFilter(desde, hasta);
  if (date.sql) { conditions.push(date.sql); params.push(...date.params); }
  const sort = { nombre_asc: 'e.titulo ASC', nombre_desc: 'e.titulo DESC', antiguos: 'e.actualizado_en ASC' };
  const orderBy = Object.hasOwn(sort, orden) ? sort[orden] : 'e.actualizado_en DESC';
  const where = conditions.join(' AND ');
  const [count] = await pool.execute('SELECT COUNT(*) AS total FROM eventos e JOIN estados_publicacion ep ON ep.estado_id=e.estado_id WHERE ' + where, params);
  const [summary] = await pool.query('SELECT ep.codigo, COUNT(e.evento_id) AS total FROM estados_publicacion ep LEFT JOIN eventos e ON e.estado_id=ep.estado_id GROUP BY ep.codigo');
  const [rows] = await pool.execute(
    'SELECT e.evento_id,e.titulo,e.etiqueta,e.slug,e.ubicacion,e.creado_en,e.actualizado_en,e.publicado_en,c.nombre AS categoria,ep.codigo AS estado_codigo,ep.nombre AS estado,m.ruta_archivo AS portada_ruta ' +
    'FROM eventos e JOIN categorias_evento c ON c.categoria_id=e.categoria_id JOIN estados_publicacion ep ON ep.estado_id=e.estado_id LEFT JOIN medios m ON m.media_id=e.portada_media_id ' +
    'WHERE ' + where + ' ORDER BY ' + orderBy + ', e.evento_id DESC LIMIT ' + safeLimit + ' OFFSET ' + offset, params
  );
  const ids = rows.map((r) => r.evento_id);
  const map = new Map(ids.map((id) => [String(id), []]));
  if (ids.length) {
    const marks = ids.map(() => '?').join(',');
    const [dates] = await pool.query("SELECT evento_id,tipo_recurrencia,DATE_FORMAT(fecha_unica,'%Y-%m-%d') AS fecha_unica,mes,dia,anio_inicio,anio_fin FROM evento_fechas WHERE evento_id IN (" + marks + ") ORDER BY fecha_unica,mes,dia", ids);
    for (const d of dates) map.get(String(d.evento_id))?.push(d);
  }
  return {
    data: rows.map((r) => ({ ...r, portada_url: mediaUrl(r.portada_ruta), portada_ruta: undefined, fechas: map.get(String(r.evento_id)) || [] })),
    resumen: Object.fromEntries(summary.map(r => [r.codigo, Number(r.total)])),
    pagination: { page: safePage, limit: safeLimit, total: count[0].total, pages: Math.ceil(count[0].total / safeLimit) }
  };
}

export async function listPublicCalendar(month) {
  const parts = month.split('-').map(Number);
  const year = parts[0], monthNumber = parts[1];
  const start = month + '-01';
  const next = new Date(Date.UTC(year, monthNumber, 1));
  const nextStart = next.getUTCFullYear() + '-' + String(next.getUTCMonth() + 1).padStart(2, '0') + '-01';
  const [rows] = await pool.execute(
    "SELECT DISTINCT e.evento_id,e.titulo,e.etiqueta,e.descripcion,e.slug,e.ubicacion,e.portada_alt,c.nombre AS categoria,e.portada_media_id,m.ruta_archivo AS portada_ruta," +
    "CASE WHEN ef.tipo_recurrencia='UNICA' THEN DATE_FORMAT(ef.fecha_unica,'%Y-%m-%d') ELSE CONCAT(YEAR(?),'-',LPAD(ef.mes,2,'0'),'-',LPAD(ef.dia,2,'0')) END AS fecha_calendario " +
    "FROM eventos e JOIN estados_publicacion ep ON ep.estado_id=e.estado_id JOIN categorias_evento c ON c.categoria_id=e.categoria_id " +
    "JOIN evento_fechas ef ON ef.evento_id=e.evento_id LEFT JOIN medios m ON m.media_id=e.portada_media_id " +
    "WHERE ep.codigo='PUBLICADO' AND ((ef.tipo_recurrencia='UNICA' AND ef.fecha_unica>=? AND ef.fecha_unica<?) " +
    "OR (ef.tipo_recurrencia='ANUAL' AND ef.mes=MONTH(?) AND ef.dia<=DAY(LAST_DAY(?)) AND (ef.anio_inicio IS NULL OR ef.anio_inicio<=YEAR(?)) AND (ef.anio_fin IS NULL OR ef.anio_fin>=YEAR(?)))) " +
    "ORDER BY fecha_calendario,e.titulo",
    [start, start, nextStart, start, start, start, start]
  );
  return rows.map((r) => ({ ...r, portada_url: mediaUrl(r.portada_ruta), portada_ruta: undefined }));
}

export async function saveEvent(input, userId, eventId = null) {
  if (!input || !Number.isInteger(Number(input.categoria_id)) || Number(input.categoria_id) < 1) throw fail('Selecciona una categoría válida.');
  if (!String(input.titulo || '').trim()) throw fail('El título es obligatorio.');
  validateDates(input.fechas);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [categories] = await connection.execute('SELECT categoria_id FROM categorias_evento WHERE categoria_id=? AND activo=1', [Number(input.categoria_id)]);
    if (!categories.length) throw fail('La categoría seleccionada no existe.');
    if (eventId === null) {
      const status = input.estado_codigo || 'BORRADOR';
      const stateId = await catalogId(connection, 'estados_publicacion', status, 'estado_id', 'El estado indicado no existe.');
      const slug = await uniqueSlug(connection, input.slug, input.titulo);
      const [created] = await connection.execute(
        'INSERT INTO eventos (categoria_id,estado_id,titulo,etiqueta,descripcion,ubicacion,slug,portada_media_id,portada_alt,tema_portada,estilo_portada,creado_por,actualizado_por,publicado_en) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [Number(input.categoria_id), stateId, String(input.titulo).trim(), input.etiqueta ?? null, input.descripcion ?? null, input.ubicacion ?? null, slug, input.portada_media_id ?? null, input.portada_alt ?? null, input.tema_portada || 'ink', input.estilo_portada || 'fullbleed', userId, userId, status === 'PUBLICADO' ? new Date() : null]
      );
      eventId = created.insertId;
    } else {
      const [currentRows] = await connection.execute('SELECT * FROM eventos WHERE evento_id=? FOR UPDATE', [eventId]);
      if (!currentRows.length) throw fail('El evento no existe.', 404);
      const current = currentRows[0];
      const title = input.titulo === undefined ? current.titulo : String(input.titulo).trim();
      const slug = await uniqueSlug(connection, input.slug || title, title, eventId);
      await connection.execute(
        'UPDATE eventos SET categoria_id=?,titulo=?,etiqueta=?,descripcion=?,ubicacion=?,slug=?,portada_media_id=?,portada_alt=?,tema_portada=?,estilo_portada=?,actualizado_por=? WHERE evento_id=?',
        [Number(input.categoria_id), title, input.etiqueta === undefined ? current.etiqueta : input.etiqueta, input.descripcion === undefined ? current.descripcion : input.descripcion, input.ubicacion === undefined ? current.ubicacion : input.ubicacion, slug, input.portada_media_id === undefined ? current.portada_media_id : input.portada_media_id, input.portada_alt === undefined ? current.portada_alt : input.portada_alt, input.tema_portada || current.tema_portada, input.estilo_portada || current.estilo_portada, userId, eventId]
      );
    }
    await replaceDates(connection, eventId, input.fechas);
    if (input.tarjetas !== undefined) await replaceCards(connection, eventId, input.tarjetas);
    await connection.commit();
    return await getEventById(eventId, true);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updatePublication(eventId, status, userId) {
  const connection = await pool.getConnection();
  try {
    const stateId = await catalogId(connection, 'estados_publicacion', status, 'estado_id', 'El estado indicado no existe.');
    const [rows] = await connection.execute('SELECT evento_id FROM eventos WHERE evento_id=?', [eventId]);
    if (!rows.length) throw fail('El evento no existe.', 404);
    await connection.execute(
      "UPDATE eventos SET estado_id=?,actualizado_por=?,publicado_en=CASE WHEN ?='PUBLICADO' THEN COALESCE(publicado_en,CURRENT_TIMESTAMP) WHEN ?='BORRADOR' THEN NULL ELSE publicado_en END WHERE evento_id=?",
      [stateId, userId, status, status, eventId]
    );
    return getEventById(eventId, true);
  } finally {
    connection.release();
  }
}

export async function getCatalogs() {
  const [categories] = await pool.query('SELECT categoria_id,codigo,nombre,descripcion FROM categorias_evento WHERE activo=1 ORDER BY nombre');
  const [states] = await pool.query('SELECT estado_id,codigo,nombre FROM estados_publicacion ORDER BY estado_id');
  const [types] = await pool.query('SELECT tipo_tarjeta_id,codigo,nombre,descripcion FROM tipos_tarjeta WHERE activo=1 ORDER BY tipo_tarjeta_id');
  return { categorias: categories, estados: states, tipos_tarjeta: types };
}
