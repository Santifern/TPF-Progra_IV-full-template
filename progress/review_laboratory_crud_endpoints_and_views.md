# Review — feature 5 (laboratory_crud_endpoints_and_views)

**Veredicto:** APPROVED

## Contexto de scope acordado

- No existe framework de migraciones en el proyecto. La tabla `labs` se crea de forma
  lazy/idempotente (`CREATE TABLE IF NOT EXISTS`) desde `src/models/lab.model.js`
  (`ensureLabsTable()`, memoizada, invocada al inicio de cada función CRUD). No se penaliza,
  acordado de antemano.
- `zod` (`^4.4.3` en `package.json`) agregada como dependencia nueva. Ya confirmada por el
  usuario, no se penaliza como desviación.

## Verificación de archivos (código real, no solo el informe)

### `src/models/lab.model.js`
- Único archivo de esta feature que importa `pg` (vía `import pool from '../config/db.js'`).
  Expone funciones simples (`findAll`, `findById`, `create`, `update`, `remove`), sin lógica de
  negocio. Cumple `docs/architecture.md` línea 20-22.

### `src/services/lab.service.js`
- Delega toda la persistencia a `lab.model.js`, cero `import` de `pg`, cero conocimiento de
  Express. Cumple `docs/architecture.md` línea 17-19, 31.

### `src/schemas/lab.schema.js`
- `z.object({ name: string min(1), block: string min(1), capacity: int positive })`. Cubre los
  tres campos críticos exigidos por el criterio de aceptación 2.

### `src/middlewares/validate.middleware.js`
- Middleware factory `validate(schema)`: `schema.safeParse(req.body)`, responde 400 con
  `{ error, details }` si falla, reemplaza `req.body` y llama `next()` si pasa. Sin acceso a DB.
  Cumple `docs/architecture.md` línea 23-25.

### `src/controllers/lab.controller.js`
- `list`, `getOne`, `create`, `update`, `remove`: parsean `req`/`res`, delegan a `lab.service.js`,
  usan `try/catch` + `next(err)`. Cero SQL, cero lógica de negocio no trivial. Cumple
  `docs/architecture.md` línea 14-16, 27, 54-58.

### `src/routes/labs.routes.js`
- `GET /`, `GET /:id`, `POST /` (con `validate(labSchema)`), `PUT /:id` (con
  `validate(labSchema)`), `DELETE /:id`. Cero lógica de negocio, cero SQL. Cumple
  `docs/architecture.md` línea 12-13.

### `src/app.js`
- Monta `labsRoutes` en `/api/labs` (línea 4, 13), mismo patrón que `apiRoutes`/`authRoutes`.

### `public/admin/admin.html`
- Sección de formulario (`#lab-form`, `data-testid="lab-form"`, inputs con
  `data-testid="lab-name-input"`/`lab-block-input`/`lab-capacity-input`, botón
  `data-testid="lab-form-submit"`) y tabla (`data-testid="labs-table"`,
  `<tbody id="labs-table-body" data-testid="labs-table-body">`). Cumple `docs/conventions.md`
  línea 33 (data-testid en todo elemento interactivo relevante).

### `public/admin/js/admin.js`
- `labRowTemplate(lab)` construye el `<tr>` con template literals vanilla JS
  (`data-testid="lab-row"`). `loadLabs()` hace `fetch('/api/labs')` e inyecta filas en
  `#labs-table-body` vía `tbody.innerHTML = labs.map(labRowTemplate).join('')`.
  `handleLabFormSubmit()` hace `fetch('/api/labs', { method: 'POST', ... })` y refresca el
  listado. No importa nada de `src/`, solo `fetch()`. Cumple criterio de aceptación 3 y
  `docs/conventions.md` línea 34-35.

### `src/middlewares/validate.middleware.test.js`
- 4 tests reales (sin mocks de Express, con `res` fake): pasa con body completo, 400 con datos
  incompletos (name/block/capacity faltantes), 400 con `capacity` negativo, 400 con body vacío.
  Ejerce explícitamente el criterio de aceptación 2.

### `src/routes/labs.routes.test.js`
- 1 test raíz con 6 subtests, contra Postgres real (`app.listen(0)`, sin mocks de `pg`): POST
  válido (201) + verifica campos, POST inválido (400), GET lista incluye el creado, GET por id,
  PUT actualiza, DELETE elimina + GET posterior devuelve 404. El bloque `finally` limpia con
  `DELETE FROM labs WHERE name LIKE '__test_lab__%'` y un borrado defensivo por id. Ejerce el
  criterio de aceptación 1 end-to-end.

## Ejecución independiente

- `./init.sh` ejecutado por el reviewer: **exit code 0**, incluida conexión real a Postgres,
  chequeo de sintaxis y tests en verde.
- `npm test` ejecutado de forma aislada: **19 tests, 19 pass, 0 fail, 0 cancelled, 0 skipped**
  (4 de `environment.test.js` + 3 de `auth.controller.test.js` + 4 de
  `validate.middleware.test.js` + 6 subtests + 1 test raíz de `labs.routes.test.js` + 1 de
  `api.routes.test.js` = 19). Sube de 8 a 19, justificado por la nueva feature.
- `grep -rn "from ['\"]pg['\"]"` en todo `src/`: único resultado `src/config/db.js`. Ningún
  controller, service, route ni middleware importa `pg` directamente.
- Verificación independiente de limpieza de datos: se corrió `SELECT COUNT(*) FROM labs` contra
  la DB real después de `npm test` → **resultado 0**, confirmando que el `finally` de
  `labs.routes.test.js` limpia correctamente y no deja filas residuales.

## Criterios de aceptación (feature 5)

1. `src/routes/labs.routes.js` expone GET/POST/PUT/DELETE conectadas a SQL real en Postgres →
   **cumplido**, verificado en código (routes → controller → service → model → pg) y en los 6
   subtests de `labs.routes.test.js` contra la base real.
2. `src/middlewares/validate.middleware.js` rechaza con 400 cualquier body Zod inválido faltando
   name/block/capacity → **cumplido**, verificado en código y en los 4 tests de
   `validate.middleware.test.js` más el subtest HTTP "POST /api/labs rechaza con 400 si faltan
   datos críticos".
3. `public/admin/js/admin.js` inyecta dinámicamente filas de labs en el DOM de `admin.html` con
   template literals vanilla JS → **cumplido**, verificado en código (`labRowTemplate`,
   `loadLabs`); sin test `node:test` automatizado por ausencia de DOM real (jsdom no está entre
   las dependencias permitidas), documentado explícitamente en el informe como verificación
   manual, consistente con `docs/conventions.md` (tests co-ubicados donde amerite) y el precedente
   de la feature 4 para lógica de frontend sin extraer.

## Checkpoints

- C1: [x] Arnés completo (`AGENTS.md`, `init.sh`, `feature_list.json`, `progress/current.md`, los
      3 docs incluyendo `docs/verification.md`); `./init.sh` exit 0.
- C2: [x] Una sola feature en `in_progress` (id 5) en `feature_list.json`.
- C3: [x] Dirección de dependencias respetada (routes → controllers → services → models → pg);
      único archivo que importa `pg` en todo `src/` es `src/config/db.js` (usado indirectamente
      por `lab.model.js`); ningún controller tiene SQL ni lógica de negocio no trivial; ningún
      service importa Express; `public/admin/js/admin.js` no importa nada de `src/`, solo
      `fetch()`; única dependencia npm nueva es `zod`, ya acordada; sin `console.log` de debug
      detectado en el código nuevo.
- C4: [x] `node --check` sin errores de sintaxis (verificado vía `./init.sh` sección 5); `npm
      test` con 19 tests, todos verdes; cada criterio de `acceptance` de la feature 5 tiene test
      (criterios 1 y 2) o verificación manual documentada (criterio 3, justificado por ausencia
      de DOM real sin agregar dependencias no acordadas); el número de tests subió de 8 a 19,
      justificado en `progress/impl_laboratory_crud_endpoints_and_views.md`.
- C5: [x] Sin archivos basura detectados; tabla `labs` verificada vacía tras `npm test`
      (`SELECT COUNT(*) FROM labs` → 0); informe de implementación presente en
      `progress/impl_laboratory_crud_endpoints_and_views.md`; feature aún en `in_progress` en
      `feature_list.json` a la espera de que el líder la cierre (correcto, el implementer no la
      marcó `done`).

## Cambios requeridos

Ninguno.
