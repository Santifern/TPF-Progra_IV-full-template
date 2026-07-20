import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './validate.middleware.js';
import { labSchema } from '../schemas/lab.schema.js';

function makeRes() {
  const res = {
    statusCode: undefined,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('validate() llama a next() cuando el body cumple el schema', () => {
  const req = { body: { name: 'Lab A', block: 'Bloque 1', capacity: 30 } };
  const res = makeRes();
  let nextCalled = false;

  const middleware = validate(labSchema);
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, undefined);
  assert.deepEqual(req.body, { name: 'Lab A', block: 'Bloque 1', capacity: 30 });
});

test('validate() responde 400 cuando faltan datos críticos (name, block, capacity)', () => {
  const req = { body: { name: 'Lab A' } };
  const res = makeRes();
  let nextCalled = false;

  const middleware = validate(labSchema);
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, 'Validación fallida');
  assert.ok(Array.isArray(res.body.details));
  assert.ok(res.body.details.length > 0);
});

test('validate() responde 400 cuando capacity no es un entero positivo', () => {
  const req = { body: { name: 'Lab A', block: 'Bloque 1', capacity: -5 } };
  const res = makeRes();
  let nextCalled = false;

  const middleware = validate(labSchema);
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
});

test('validate() responde 400 cuando el body está completamente vacío', () => {
  const req = { body: {} };
  const res = makeRes();
  let nextCalled = false;

  const middleware = validate(labSchema);
  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
});
