import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../app.js';
import pool from '../config/db.js';

// Estos tests golpean la base de Postgres real de desarrollo (mismo patrón
// que labs.routes.test.js). Usamos un prefijo claramente identificable como
// test data y limpiamos todo lo insertado al finalizar para no dejar filas
// basura persistentes.

const TEST_PREFIX = '__test_reservation__';

function request(method, url, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const { hostname, port, pathname } = new URL(url);

    const req = http.request(
      {
        hostname,
        port,
        path: pathname,
        method,
        headers: data
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(data),
            }
          : {},
      },
      (res) => {
        let chunks = '';
        res.on('data', (chunk) => {
          chunks += chunk;
        });
        res.on('end', () => {
          const parsed = chunks ? JSON.parse(chunks) : undefined;
          resolve({ statusCode: res.statusCode, body: parsed });
        });
      }
    );

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

test('GET /api/reservations contra Postgres real', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api/reservations`;
  let insertedId;

  try {
    await t.test('devuelve un array (vacío o no) con status 200', async () => {
      const { statusCode, body } = await request('GET', base);

      assert.equal(statusCode, 200);
      assert.ok(Array.isArray(body));
    });

    await t.test('incluye una reserva insertada directamente en la tabla', async () => {
      const { rows } = await pool.query(
        `INSERT INTO reservations (lab_id, requester_email, start_time, end_time, status)
         VALUES (NULL, $1, $2, $3, 'confirmed')
         RETURNING id`,
        [
          `${TEST_PREFIX}alumno@uca.edu.py`,
          '2026-08-03T10:00:00.000Z',
          '2026-08-03T11:00:00.000Z',
        ]
      );
      insertedId = rows[0].id;

      const { statusCode, body } = await request('GET', base);

      assert.equal(statusCode, 200);
      assert.ok(body.some((reservation) => reservation.id === insertedId));
    });
  } finally {
    server.close();
    await pool.query('DELETE FROM reservations WHERE requester_email LIKE $1', [
      `${TEST_PREFIX}%`,
    ]);
  }
});

test('POST /api/reservations — reglas de negocio y overlap (feature 7)', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api/reservations`;
  let labId;
  let existingReservationId;
  let createdId;

  try {
    const labResult = await pool.query(
      `INSERT INTO labs (name, block, capacity) VALUES ($1, 'Bloque Test', 20) RETURNING id`,
      [`${TEST_PREFIX}Lab`]
    );
    labId = labResult.rows[0].id;

    // Se insertan como objetos Date (no strings ISO crudos) para que la
    // comparación de solapamiento sea consistente con el flujo real: el
    // controller recibe el body validado por Zod (`z.coerce.date()`), que
    // entrega objetos Date al model. Insertar strings crudas contra una
    // columna `timestamp` (sin tz) en una sesión con timezone distinta de
    // UTC produce un corrimiento horario en Postgres y rompe la comparación.
    const existingResult = await pool.query(
      `INSERT INTO reservations (lab_id, requester_email, start_time, end_time, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id`,
      [
        labId,
        `${TEST_PREFIX}existente@uca.edu.py`,
        new Date('2026-08-11T10:00:00.000Z'),
        new Date('2026-08-11T12:00:00.000Z'),
      ]
    );
    existingReservationId = existingResult.rows[0].id;

    await t.test('rechaza con 400 si falta un campo requerido (requester_email)', async () => {
      const { statusCode, body } = await request('POST', base, {
        lab_id: labId,
        start_time: '2026-08-11T14:00:00.000Z',
        end_time: '2026-08-11T15:00:00.000Z',
      });

      assert.equal(statusCode, 400);
      assert.ok(body.error);
    });

    await t.test('rechaza con 409 si start_time cae en fin de semana', async () => {
      // 2026-08-15 es sábado.
      const { statusCode, body } = await request('POST', base, {
        lab_id: labId,
        requester_email: `${TEST_PREFIX}finde@uca.edu.py`,
        start_time: '2026-08-15T10:00:00.000Z',
        end_time: '2026-08-15T11:00:00.000Z',
      });

      assert.equal(statusCode, 409);
      assert.ok(body.error);
    });

    await t.test('rechaza con 409 si el horario se solapa con una reserva existente', async () => {
      const { statusCode, body } = await request('POST', base, {
        lab_id: labId,
        requester_email: `${TEST_PREFIX}solapado@uca.edu.py`,
        start_time: '2026-08-11T11:00:00.000Z',
        end_time: '2026-08-11T13:00:00.000Z',
      });

      assert.equal(statusCode, 409);
      assert.ok(body.error);
    });

    await t.test('crea la reserva con 201 cuando no hay conflictos', async () => {
      const { statusCode, body } = await request('POST', base, {
        lab_id: labId,
        requester_email: `${TEST_PREFIX}valido@uca.edu.py`,
        start_time: '2026-08-11T14:00:00.000Z',
        end_time: '2026-08-11T15:00:00.000Z',
      });

      assert.equal(statusCode, 201);
      assert.ok(body.id);
      assert.equal(body.lab_id, labId);
      assert.equal(body.requester_email, `${TEST_PREFIX}valido@uca.edu.py`);
      createdId = body.id;
    });

    await t.test('la reserva creada aparece luego en el GET', async () => {
      const { statusCode, body } = await request('GET', base);

      assert.equal(statusCode, 200);
      assert.ok(body.some((reservation) => reservation.id === createdId));
    });
  } finally {
    server.close();
    await pool.query('DELETE FROM reservations WHERE requester_email LIKE $1', [
      `${TEST_PREFIX}%`,
    ]);
    if (existingReservationId) {
      await pool.query('DELETE FROM reservations WHERE id = $1', [existingReservationId]);
    }
    if (labId) {
      await pool.query('DELETE FROM labs WHERE id = $1', [labId]);
    }
  }
});
