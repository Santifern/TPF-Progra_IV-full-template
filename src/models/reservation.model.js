import pool from '../config/db.js';

/**
 * Único archivo (junto a src/config/db.js) que habla directamente con
 * Postgres para la entidad "reservations". No hay todavía un framework de
 * migraciones en este proyecto, así que la tabla se crea aquí mismo con un
 * `CREATE TABLE IF NOT EXISTS` que se ejecuta una única vez al importar el
 * módulo (mismo patrón que `lab.model.js`, ver `ensureReservationsTable`).
 *
 * Esta feature (6) solo requiere el listado (`findAll`). Se deja `create`
 * ya implementado para no bloquear la feature 7 (validación de overlap y
 * POST real), pero esta feature no depende de él ni lo expone por rutas.
 */

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS reservations (
    id SERIAL PRIMARY KEY,
    lab_id INTEGER REFERENCES labs(id),
    requester_email TEXT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed'
  )
`;

let ensureTablePromise;

/**
 * Crea la tabla `reservations` si no existe. Idempotente: se puede llamar
 * varias veces sin efectos secundarios adicionales. Memoiza la promesa para
 * no disparar el DDL más de una vez por proceso.
 *
 * @returns {Promise<void>}
 */
export function ensureReservationsTable() {
  if (!ensureTablePromise) {
    ensureTablePromise = pool.query(CREATE_TABLE_SQL);
  }
  return ensureTablePromise;
}

/**
 * @returns {Promise<Array<{
 *   id: number,
 *   lab_id: number|null,
 *   requester_email: string,
 *   start_time: Date,
 *   end_time: Date,
 *   status: string,
 * }>>}
 */
export async function findAll() {
  await ensureReservationsTable();
  const { rows } = await pool.query(
    'SELECT id, lab_id, requester_email, start_time, end_time, status FROM reservations ORDER BY start_time ASC'
  );
  return rows;
}

/**
 * Busca reservas `confirmed` del mismo `lab_id` que se solapen con el rango
 * `[start_time, end_time)` recibido, aplicando la fórmula matemática de
 * solapamiento (`NewStart < ExistingEnd AND NewEnd > ExistingStart`).
 *
 * Esta query vive en el model (y no en `overlap.service.js`) porque
 * `docs/architecture.md` establece como regla dura que **ningún archivo
 * fuera de `src/models/` importa `pg`**; el service solo invoca esta
 * función y decide la lógica de negocio (qué hacer si hay solapamiento).
 *
 * @param {{lab_id: number, start_time: string|Date, end_time: string|Date}} params
 * @returns {Promise<Array<{id: number, lab_id: number|null, requester_email: string, start_time: Date, end_time: Date, status: string}>>}
 */
export async function findOverlapping({ lab_id, start_time, end_time }) {
  await ensureReservationsTable();
  const { rows } = await pool.query(
    `SELECT id, lab_id, requester_email, start_time, end_time, status
     FROM reservations
     WHERE lab_id = $1
       AND status = 'confirmed'
       AND start_time < $3
       AND end_time > $2`,
    [lab_id, start_time, end_time]
  );
  return rows;
}

/**
 * @param {{lab_id: number, requester_email: string, start_time: string|Date, end_time: string|Date, status?: string}} data
 * @returns {Promise<{id: number, lab_id: number|null, requester_email: string, start_time: Date, end_time: Date, status: string}>}
 */
export async function create({ lab_id, requester_email, start_time, end_time, status }) {
  await ensureReservationsTable();
  const { rows } = await pool.query(
    `INSERT INTO reservations (lab_id, requester_email, start_time, end_time, status)
     VALUES ($1, $2, $3, $4, COALESCE($5, 'confirmed'))
     RETURNING id, lab_id, requester_email, start_time, end_time, status`,
    [lab_id, requester_email, start_time, end_time, status]
  );
  return rows[0];
}
