import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { JWT_SECRET, ADMIN_PASSWORD } from '../config/environment.js';

function post(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const { hostname, port, pathname } = new URL(url);

    const req = http.request(
      {
        hostname,
        port,
        path: pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let chunks = '';
        res.on('data', (chunk) => {
          chunks += chunk;
        });
        res.on('end', () => {
          resolve({ statusCode: res.statusCode, body: chunks });
        });
      }
    );

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

test('POST /api/auth/login firma un JWT válido para email @uca.edu.py y password correcto', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const { statusCode, body } = await post(
      `http://127.0.0.1:${port}/api/auth/login`,
      { email: 'estudiante@uca.edu.py', password: ADMIN_PASSWORD }
    );

    assert.equal(statusCode, 200);
    const parsed = JSON.parse(body);
    assert.ok(typeof parsed.token === 'string' && parsed.token.length > 0);

    const decoded = jwt.verify(parsed.token, JWT_SECRET);
    assert.equal(decoded.email, 'estudiante@uca.edu.py');
  } finally {
    server.close();
  }
});

test('POST /api/auth/login rechaza un email que no termina en @uca.edu.py', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const { statusCode, body } = await post(
      `http://127.0.0.1:${port}/api/auth/login`,
      { email: 'estudiante@gmail.com', password: ADMIN_PASSWORD }
    );

    assert.equal(statusCode, 401);
    const parsed = JSON.parse(body);
    assert.ok(parsed.error);
  } finally {
    server.close();
  }
});

test('POST /api/auth/login rechaza un password incorrecto', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const { statusCode, body } = await post(
      `http://127.0.0.1:${port}/api/auth/login`,
      { email: 'estudiante@uca.edu.py', password: 'password-incorrecta' }
    );

    assert.equal(statusCode, 401);
    const parsed = JSON.parse(body);
    assert.ok(parsed.error);
  } finally {
    server.close();
  }
});
