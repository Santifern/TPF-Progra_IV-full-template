import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEnvironment } from './environment.js';

const validEnv = {
  PORT: '3000',
  PGHOST: 'localhost',
  PGPORT: '5433',
  PGUSER: 'postgres',
  PGPASSWORD: 'ADMIN',
  PGDATABASE: 'TPF-info_iv',
  JWT_SECRET: 'changeit',
  ADMIN_PASSWORD: 'testpassword123',
};

test('validateEnvironment retorna las variables validadas si todas están presentes', () => {
  const result = validateEnvironment(validEnv);
  assert.deepEqual(result, validEnv);
});

test('validateEnvironment lanza un Error si falta una variable requerida', () => {
  const { PGPASSWORD, ...envSinPassword } = validEnv;
  assert.throws(
    () => validateEnvironment(envSinPassword),
    (err) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /PGPASSWORD/);
      return true;
    }
  );
});

test('validateEnvironment lanza un Error si una variable requerida está vacía', () => {
  const envConVacia = { ...validEnv, JWT_SECRET: '' };
  assert.throws(
    () => validateEnvironment(envConVacia),
    (err) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /JWT_SECRET/);
      return true;
    }
  );
});

test('validateEnvironment lista todas las variables faltantes en el mensaje', () => {
  assert.throws(
    () => validateEnvironment({}),
    (err) => {
      assert.match(err.message, /PORT/);
      assert.match(err.message, /PGHOST/);
      assert.match(err.message, /JWT_SECRET/);
      return true;
    }
  );
});
