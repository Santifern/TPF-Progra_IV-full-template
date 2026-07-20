# Review — feature 3 (database_infrastructure_connection)

**Veredicto:** APPROVED

## Verificación de archivos

### `.env`
Contiene exactamente `PORT=3000`, `PGHOST=localhost`, `PGPORT=5433`, `PGUSER=postgres`,
`PGPASSWORD=ADMIN`, `PGDATABASE=TPF-info_iv`, `JWT_SECRET=changeit`. Sin residuos de
`DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_NAME` ni líneas comentadas viejas. Correcto.

### `src/config/environment.js`
- Named exports de las 7 variables requeridas (`PORT`, `PGHOST`, `PGPORT`, `PGUSER`,
  `PGPASSWORD`, `PGDATABASE`, `JWT_SECRET`), todas ya validadas al importar el módulo.
- `validateEnvironment(env)` es una función pura (no lee/muta `process.env` directamente,
  recibe el objeto como parámetro), lanza `Error` descriptivo listando cada variable
  faltante o vacía. Cumple `docs/conventions.md` (ESM puro, sin `any` — n/a en JS —, sin
  `console.log` de debug).
- Único archivo junto a `db.js` que interactúa con configuración de conexión; no importa
  `pg` directamente (solo `dotenv/config`). Respeta `docs/architecture.md`.

### `src/config/db.js`
- Único archivo en `src/` (además de `init.sh`, que es harness fuera de scope de la
  feature) que hace `import pg from 'pg'`. Verificado con grep global: ningún controller,
  service, model o route importa `pg` (los directorios `controllers/`, `services/`,
  `models/` siguen vacíos; no se creó nada fuera de scope).
- Inicializa `pg.Pool` con los valores de `environment.js`, expone `getPool()` y default
  export del pool. Cumple criterio de aceptación.

### `index.js`
- Ejecuta `await pool.query('SELECT 1')` en un `try/catch` antes de `app.listen`.
- Si falla: `console.error` con mensaje descriptivo (no stack trace crudo) +
  `process.exit(1)`, sin llegar a escuchar el puerto. Manejo controlado, cumple criterio.
- No contiene SQL de negocio ni lógica compleja; solo el health-check de arranque.

### `src/config/environment.test.js`
- 4 tests con `node:test`/`node:assert/strict` que ejercitan `validateEnvironment` con
  objetos simulados (nunca tocan `process.env` global). Cubren: caso válido, variable
  faltante, variable vacía, y listado completo de variables faltantes. Nombrado y
  co-ubicado correctamente según `docs/conventions.md`.

## Ejecución independiente

- `./init.sh` ejecutado por el reviewer: **exit code 0**, con la sección 2
  ("Verificando conexión a Postgres") en verde (`[OK] Conexión a Postgres exitosa`),
  sin excepciones.
- `npm test` ejecutado de forma aislada: **5 tests, 5 pass, 0 fail**
  (1 de feature 1 `GET /api responde 200...` + 4 nuevos de `environment.test.js`).
  Sin regresión respecto a la feature anterior.

## Criterios de aceptación (feature 3)

1. `environment.js` centraliza y exporta named exports validados, lanza Error si falta
   alguna → **cumplido**, verificado en código y en tests.
2. `db.js` inicializa `pg.Pool` con esos valores y lo exporta → **cumplido**.
3. `index.js` verifica conexión antes de escuchar, con manejo de error controlado y
   `process.exit` distinto de 0 → **cumplido**, verificado en código.
4. `environment.test.js` verifica que falta una variable requerida lanza Error, sin mutar
   `process.env` global → **cumplido**, verificado ejecutando los tests.
5. Verificación manual de arranque exitoso y fallo controlado documentada en
   `progress/impl_database_infrastructure_connection.md` con evidencia real (salidas de
   comando `node index.js` exitoso y con `PGPASSWORD=wrongpass` fallando con exit 1,
   confirmando que `.env` en disco no fue mutado) → **cumplido**.

## Checkpoints

- C1: [x] Arnés completo, docs presentes, `./init.sh` termina en exit 0 (incluida Postgres).
- C2: [x] Una sola feature en `in_progress` (id 3); `progress/current.md` no introduce
      inconsistencias para esta revisión.
- C3: [x] Dirección de dependencias respetada; único archivo fuera de scope de models que
      importa `pg` es `src/config/db.js`, permitido explícitamente por
      `docs/architecture.md`/`acceptance` de esta feature; sin lógica de negocio en
      `index.js`; sin `console.log` de debug; sin dependencias npm nuevas.
- C4: [x] `node --check` sin errores; `npm test` con 5 tests, todos verdes; cada criterio
      de aceptación tiene test o verificación manual documentada con evidencia; el número
      de tests no bajó (subió de 1 a 5, justificado).
- C5: [x] Sin archivos basura detectados; informe de implementación presente en
      `progress/impl_database_infrastructure_connection.md`; feature aún en
      `in_progress` en `feature_list.json` a la espera de que el líder la cierre
      (correcto, el implementer no debe marcarla `done`).

## Cambios requeridos

Ninguno.
