import { test } from 'node:test';
import assert from 'node:assert/strict';
import pool from '../config/db.js';
import { ensureReservationsTable } from '../models/reservation.model.js';
import { ensureLabsTable } from '../models/lab.model.js';
import { hasOverlap } from './overlap.service.js';

// Ejercita overlap.service.js contra Postgres real, insertando y limpiando
// filas de test con prefijo identificable (mismo patrón que
// reservations.routes.test.js). `lab_id` referencia `labs(id)`, así que se
// crea un laboratorio de test real para respetar la FK.
//
// Todos los timestamps se pasan como objetos `Date` (no strings ISO
// crudas), igual que en el flujo real (el controller recibe el body ya
// coercionado por Zod con `z.coerce.date()` antes de llegar al service).
// Insertar strings crudas contra una columna `timestamp` (sin tz) en una
// sesión con timezone distinta de UTC produce un corrimiento horario en
// Postgres y rompería la comparación de solapamiento.

const TEST_PREFIX = '__test_overlap__';
let LAB_ID;

test('overlap.service.js#hasOverlap', async (t) => {
  await ensureReservationsTable();
  await ensureLabsTable();

  const labResult = await pool.query(
    `INSERT INTO labs (name, block, capacity) VALUES ($1, 'Bloque Test', 10) RETURNING id`,
    [`${TEST_PREFIX}Lab`]
  );
  LAB_ID = labResult.rows[0].id;

  const { rows } = await pool.query(
    `INSERT INTO reservations (lab_id, requester_email, start_time, end_time, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING id`,
    [
      LAB_ID,
      `${TEST_PREFIX}existente@uca.edu.py`,
      new Date('2026-08-10T10:00:00.000Z'),
      new Date('2026-08-10T12:00:00.000Z'),
    ]
  );
  const existingId = rows[0].id;

  try {
    await t.test('detecta solapamiento parcial (empieza antes, termina dentro)', async () => {
      const overlaps = await hasOverlap({
        labId: LAB_ID,
        startTime: new Date('2026-08-10T09:00:00.000Z'),
        endTime: new Date('2026-08-10T11:00:00.000Z'),
      });
      assert.equal(overlaps, true);
    });

    await t.test('detecta solapamiento total (contiene por completo)', async () => {
      const overlaps = await hasOverlap({
        labId: LAB_ID,
        startTime: new Date('2026-08-10T09:30:00.000Z'),
        endTime: new Date('2026-08-10T12:30:00.000Z'),
      });
      assert.equal(overlaps, true);
    });

    await t.test('detecta horario idéntico', async () => {
      const overlaps = await hasOverlap({
        labId: LAB_ID,
        startTime: new Date('2026-08-10T10:00:00.000Z'),
        endTime: new Date('2026-08-10T12:00:00.000Z'),
      });
      assert.equal(overlaps, true);
    });

    await t.test('no detecta solapamiento cuando los horarios no se tocan', async () => {
      const overlaps = await hasOverlap({
        labId: LAB_ID,
        startTime: new Date('2026-08-10T13:00:00.000Z'),
        endTime: new Date('2026-08-10T14:00:00.000Z'),
      });
      assert.equal(overlaps, false);
    });

    await t.test('no detecta solapamiento cuando termina justo al empezar la existente', async () => {
      const overlaps = await hasOverlap({
        labId: LAB_ID,
        startTime: new Date('2026-08-10T08:00:00.000Z'),
        endTime: new Date('2026-08-10T10:00:00.000Z'),
      });
      assert.equal(overlaps, false);
    });
  } finally {
    await pool.query('DELETE FROM reservations WHERE id = $1', [existingId]);
    await pool.query('DELETE FROM reservations WHERE requester_email LIKE $1', [
      `${TEST_PREFIX}%`,
    ]);
    await pool.query('DELETE FROM labs WHERE id = $1', [LAB_ID]);
  }
});
