import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../app.js';
import pool from '../config/db.js';

// Estos tests golpean la base de Postgres real de desarrollo (mismo patrón
// que auth.controller.test.js / environment.test.js). Usamos un prefijo
// claramente identificable como test data y limpiamos todo lo insertado al
// finalizar para no dejar filas basura persistentes.

const TEST_PREFIX = '__test_lab__';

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

test('CRUD completo de /api/labs contra Postgres real', async (t) => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api/labs`;
  let createdId;

  try {
    await t.test('POST /api/labs crea un laboratorio con datos válidos', async () => {
      const { statusCode, body } = await request('POST', base, {
        name: `${TEST_PREFIX}Lab A`,
        block: 'Bloque 1',
        capacity: 25,
      });

      assert.equal(statusCode, 201);
      assert.ok(body.id);
      assert.equal(body.name, `${TEST_PREFIX}Lab A`);
      assert.equal(body.block, 'Bloque 1');
      assert.equal(body.capacity, 25);
      createdId = body.id;
    });

    await t.test('POST /api/labs rechaza con 400 si faltan datos críticos', async () => {
      const { statusCode, body } = await request('POST', base, {
        name: `${TEST_PREFIX}Incompleto`,
      });

      assert.equal(statusCode, 400);
      assert.ok(body.error);
    });

    await t.test('GET /api/labs incluye el laboratorio creado', async () => {
      const { statusCode, body } = await request('GET', base);

      assert.equal(statusCode, 200);
      assert.ok(Array.isArray(body));
      assert.ok(body.some((lab) => lab.id === createdId));
    });

    await t.test('GET /api/labs/:id devuelve el laboratorio creado', async () => {
      const { statusCode, body } = await request('GET', `${base}/${createdId}`);

      assert.equal(statusCode, 200);
      assert.equal(body.id, createdId);
    });

    await t.test('PUT /api/labs/:id actualiza el laboratorio', async () => {
      const { statusCode, body } = await request('PUT', `${base}/${createdId}`, {
        name: `${TEST_PREFIX}Lab A Editado`,
        block: 'Bloque 2',
        capacity: 40,
      });

      assert.equal(statusCode, 200);
      assert.equal(body.name, `${TEST_PREFIX}Lab A Editado`);
      assert.equal(body.block, 'Bloque 2');
      assert.equal(body.capacity, 40);
    });

    await t.test('DELETE /api/labs/:id elimina el laboratorio', async () => {
      const { statusCode } = await request('DELETE', `${base}/${createdId}`);
      assert.equal(statusCode, 204);

      const { statusCode: getStatus } = await request('GET', `${base}/${createdId}`);
      assert.equal(getStatus, 404);
      createdId = undefined;
    });
  } finally {
    server.close();
    // Limpieza defensiva por si algún assert falló antes del DELETE.
    if (createdId) {
      await pool.query('DELETE FROM labs WHERE id = $1', [createdId]);
    }
    await pool.query('DELETE FROM labs WHERE name LIKE $1', [`${TEST_PREFIX}%`]);
  }
});
