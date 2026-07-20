import pool from '../config/db.js';

/**
 * Único archivo (junto a src/config/db.js) que habla directamente con
 * Postgres para la entidad "labs". No hay todavía un framework de
 * migraciones en este proyecto, así que la tabla se crea aquí mismo con un
 * `CREATE TABLE IF NOT EXISTS` que se ejecuta una única vez al importar el
 * módulo (ver `ensureLabsTable`, invocada al final del archivo).
 */

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS labs (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    block TEXT NOT NULL,
    capacity INTEGER NOT NULL
  )
`;

let ensureTablePromise;

/**
 * Crea la tabla `labs` si no existe. Idempotente: se puede llamar varias
 * veces sin efectos secundarios adicionales. Memoiza la promesa para no
 * disparar el DDL más de una vez por proceso.
 *
 * @returns {Promise<void>}
 */
export function ensureLabsTable() {
  if (!ensureTablePromise) {
    ensureTablePromise = pool.query(CREATE_TABLE_SQL);
  }
  return ensureTablePromise;
}

/**
 * @returns {Promise<Array<{id: number, name: string, block: string, capacity: number}>>}
 */
export async function findAll() {
  await ensureLabsTable();
  const { rows } = await pool.query(
    'SELECT id, name, block, capacity FROM labs ORDER BY id ASC'
  );
  return rows;
}

/**
 * @param {number} id
 * @returns {Promise<{id: number, name: string, block: string, capacity: number} | null>}
 */
export async function findById(id) {
  await ensureLabsTable();
  const { rows } = await pool.query(
    'SELECT id, name, block, capacity FROM labs WHERE id = $1',
    [id]
  );
  return rows[0] ?? null;
}

/**
 * @param {{name: string, block: string, capacity: number}} data
 * @returns {Promise<{id: number, name: string, block: string, capacity: number}>}
 */
export async function create({ name, block, capacity }) {
  await ensureLabsTable();
  const { rows } = await pool.query(
    'INSERT INTO labs (name, block, capacity) VALUES ($1, $2, $3) RETURNING id, name, block, capacity',
    [name, block, capacity]
  );
  return rows[0];
}

/**
 * @param {number} id
 * @param {{name: string, block: string, capacity: number}} data
 * @returns {Promise<{id: number, name: string, block: string, capacity: number} | null>}
 */
export async function update(id, { name, block, capacity }) {
  await ensureLabsTable();
  const { rows } = await pool.query(
    'UPDATE labs SET name = $1, block = $2, capacity = $3 WHERE id = $4 RETURNING id, name, block, capacity',
    [name, block, capacity, id]
  );
  return rows[0] ?? null;
}

/**
 * @param {number} id
 * @returns {Promise<boolean>} true si se eliminó una fila
 */
export async function remove(id) {
  await ensureLabsTable();
  const { rowCount } = await pool.query('DELETE FROM labs WHERE id = $1', [id]);
  return rowCount > 0;
}
