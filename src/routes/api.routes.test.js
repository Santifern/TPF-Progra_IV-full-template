import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../app.js';

function get(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode, body: data });
        });
      })
      .on('error', reject);
  });
}

test('GET /api responde 200 con { status: "ok" }', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const { statusCode, body } = await get(`http://127.0.0.1:${port}/api`);

    assert.equal(statusCode, 200);
    assert.deepEqual(JSON.parse(body), { status: 'ok' });
  } finally {
    server.close();
  }
});
