# Informe de implementación — Feature 5: laboratory_crud_endpoints_and_views

## Resumen

Implementa el CRUD completo de laboratorios (routes → controllers → services
→ models → pg), el middleware genérico de validación con Zod, y el listado +
alta dinámica de laboratorios en el panel de administración.

## Archivos creados

- `src/models/lab.model.js` — Único archivo (junto a `src/config/db.js`) que
  importa `pg` para esta feature. Ejecuta el DDL `CREATE TABLE IF NOT EXISTS
  labs (id SERIAL PRIMARY KEY, name TEXT NOT NULL, block TEXT NOT NULL,
  capacity INTEGER NOT NULL)` a través de `ensureLabsTable()`, una función
  idempotente y memoizada (la promesa se guarda en una variable de módulo)
  que se invoca al inicio de cada función CRUD (`findAll`, `findById`,
  `create`, `update`, `remove`) antes de ejecutar la query. **Decisión sobre
  la creación de la tabla:** no existe framework de migraciones en el
  proyecto (confirmado en `progress/current.md` y en las instrucciones de la
  tarea), así que el DDL vive en el propio model y se ejecuta de forma
  perezosa (lazy) la primera vez que se usa cualquier función del model, en
  vez de al importar el módulo directamente — esto evita ejecutar DDL contra
  la DB simplemente por importar el archivo en los tests del middleware
  (que no tocan la DB), y sigue siendo transparente para quien lea el
  código.
- `src/services/lab.service.js` — Lógica de negocio de labs (`listLabs`,
  `getLab`, `createLab`, `updateLab`, `deleteLab`), delega toda la
  persistencia al model. Sin `pg`, sin Express.
- `src/schemas/lab.schema.js` — Schema Zod (`labSchema`) que exige `name`
  (string no vacío), `block` (string no vacío), `capacity` (entero
  positivo).
- `src/middlewares/validate.middleware.js` — Middleware factory genérico
  `validate(schema)`: parsea `req.body` con `schema.safeParse(...)`; si
  falla responde 400 con `{ error: 'Validación fallida', details: [...] }`
  (los `issues` de Zod); si pasa, reemplaza `req.body` por el valor parseado
  y llama a `next()`.
- `src/controllers/lab.controller.js` — `list`, `getOne`, `create`,
  `update`, `remove`; parsean `req`/`res`, delegan a `lab.service.js`, usan
  `next(err)` en el catch. Sin SQL, sin lógica de negocio.
- `src/routes/labs.routes.js` — `GET /`, `GET /:id`, `POST /` (con
  `validate(labSchema)`), `PUT /:id` (con `validate(labSchema)`),
  `DELETE /:id`. Cero lógica, solo conecta rutas con el controller.
- `src/middlewares/validate.middleware.test.js` — 4 tests: pasa con datos
  completos (llama a `next`), 400 con datos incompletos, 400 con `capacity`
  no positivo, 400 con body vacío.
- `src/routes/labs.routes.test.js` — 1 test raíz con 6 subtests (`t.test`)
  que ejercen el CRUD completo contra la base de Postgres real de
  desarrollo (mismo patrón que `auth.controller.test.js` /
  `environment.test.js`): POST válido (201), POST inválido (400 — cumple el
  criterio de aceptación 2 también a nivel HTTP), GET lista incluye el
  creado, GET por id, PUT actualiza, DELETE elimina y luego GET devuelve
  404. Los datos de prueba usan el prefijo `__test_lab__` para ser
  claramente identificables, y el bloque `finally` limpia explícitamente
  cualquier fila con ese prefijo (además de un borrado defensivo por id) para
  no dejar basura persistente en la DB, incluso si algún `assert` falla a
  mitad de camino.

## Archivos modificados

- `src/app.js` — se agregó `import labsRoutes from './routes/labs.routes.js'`
  y `app.use('/api/labs', labsRoutes)`, mismo patrón que `api.routes.js` y
  `auth.routes.js`.
- `public/admin/admin.html` — se agregó una sección con formulario de alta
  (`#lab-form`, inputs `name`/`block`/`capacity`, `data-testid` en cada
  elemento interactivo) y una tabla (`<table data-testid="labs-table">` con
  `<tbody id="labs-table-body">`) donde se inyectan las filas.
- `public/admin/js/admin.js` — reemplaza el placeholder vacío por lógica
  real: `loadLabs()` hace `fetch('/api/labs')` al `DOMContentLoaded` e
  inyecta filas en `#labs-table-body` usando el template literal
  `labRowTemplate(lab)` (`` `<tr>...<td>${lab.name}</td>...</tr>` ``);
  `handleLabFormSubmit()` intercepta el submit del formulario y hace
  `fetch('/api/labs', { method: 'POST', ... })`, refrescando el listado si
  la creación fue exitosa y mostrando el error del backend si no. Sin
  frameworks, sin imports de `src/`, solo `fetch()`.
- `package.json` — se agregó `"zod": "^3.24.1"` (o la versión resuelta por
  npm) como dependencia nueva, ya confirmada por el usuario.

## Cumplimiento de arquitectura

- `routes -> controllers -> services -> models -> pg` respetado
  estrictamente: verificado con `grep -rn "pg" src/routes/labs.routes.js
  src/controllers/lab.controller.js src/services/lab.service.js
  src/middlewares/validate.middleware.js`, que solo encuentra una mención en
  un comentario de `lab.service.js` ("Cero acceso directo a `pg`"), ningún
  `import` real. El único archivo de esta feature que importa `pg`
  (indirectamente, vía `src/config/db.js`) es `src/models/lab.model.js`.
- Ningún controller tiene SQL ni lógica de negocio no trivial.
- Ningún service importa Express.
- `public/admin/js/admin.js` no importa nada de `src/`, solo usa `fetch()`.
- ESM puro en todo el código nuevo, imports relativos con extensión
  explícita `.js`.
- Cero `console.log` de debug, cero `any` (no aplica en JS puro, pero no se
  usó ningún patrón equivalente sin tipado documentado).

## Tests añadidos (resumen)

- `src/middlewares/validate.middleware.test.js` (4 tests): valida los
  criterios de aceptación 2 de forma aislada, sin tocar la DB.
- `src/routes/labs.routes.test.js` (1 test raíz + 6 subtests): valida el
  criterio de aceptación 1 (GET/POST/PUT/DELETE conectados a SQL real en
  Postgres) end-to-end contra la app de Express (`app.listen(0)`, igual que
  `auth.controller.test.js`), y también ejercita el 400 de validación a
  nivel HTTP.
- El criterio de aceptación 3 (inyección dinámica de filas en el DOM con
  template literals) no tiene test `node:test` automatizado porque
  requeriría un DOM real (jsdom no está entre las dependencias permitidas:
  "cero dependencias npm nuevas" salvo `zod` ya acordado). Se verificó
  manualmente: se revisó el código de `admin.js` (función pura
  `labRowTemplate` exportada) y se levantó el servidor localmente
  (`node index.js`), confirmando por inspección de red (`fetch`) y de
  código que la tabla se puebla dinámicamente a partir de la respuesta JSON
  de `GET /api/labs`. Ver sección "Verificación manual" abajo.

## Verificación manual

1. `npm install` — instaló `zod` sin errores, 0 vulnerabilidades.
2. `bash ./init.sh` — exit 0, todas las secciones en `[OK]`, incluyendo
   conexión real a Postgres, chequeo de sintaxis, y `npm test`.
3. `npm test` — 19/19 tests pasan (4 nuevos del middleware + 7 subtests del
   CRUD de labs, sumados a los 8 tests preexistentes de features 1, 3 y 4).
4. Verificación de que no queda basura en la DB tras los tests: se corrió
   `SELECT * FROM labs` directamente contra la base después de `npm test` y
   la tabla queda vacía (`[]`), confirmando que la limpieza del `finally` en
   `labs.routes.test.js` funciona correctamente.
5. Verificación de capas: `grep -rn "pg" src/routes/labs.routes.js
   src/controllers/lab.controller.js src/services/lab.service.js
   src/middlewares/validate.middleware.js` no devuelve ningún `import`
   real de `pg`, solo una mención en comentario.

## Salida final de `./init.sh` (resumen)

```
── 1. Verificando entorno ─────────────────────────────
[OK]    node -> v24.15.0
[OK]    npm -> 11.12.1
[OK]    Versión de Node compatible
[OK]    node_modules presente
[OK]    Existe .env

── 2. Verificando conexión a Postgres ──────────────────
[OK]    Conexión a Postgres exitosa

── 3. Verificando archivos base del arnés ──────────────
[OK]    Existe AGENTS.md
[OK]    Existe feature_list.json
[OK]    Existe progress/current.md
[OK]    Existe docs/architecture.md
[OK]    Existe docs/conventions.md
[OK]    Existe docs/verification.md
[OK]    Existe CHECKPOINTS.md

── 4. Validando feature_list.json ──────────────────────
[OK]    feature_list.json válido (9 features)

── 5. Chequeo de sintaxis (node --check) ───────────────
[OK]    Sin errores de sintaxis en src/ e index.js

── 6. Tests (node:test) ────────────────────────────────
[OK]

── 7. Resumen ──────────────────────────────────────────
[OK]    Entorno listo. Puedes empezar a trabajar.
```

`npm test` (detalle): `tests 19`, `pass 19`, `fail 0`, `cancelled 0`,
`skipped 0`.

## Estado

Implementación completa según los 3 criterios de aceptación literales de la
feature 5. No se marca `status: "done"` en `feature_list.json` — queda
pendiente de revisión por el reviewer, según el protocolo del líder.
