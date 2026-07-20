# Review — feature 1 (project_harness_and_server_initialization)

**Veredicto:** APPROVED

## Verificación de acceptance criteria

1. "index.js importa y ejecuta el servidor, escuchando en el puerto definido por la variable PORT de .env"
   - `index.js:1-8` — importa `dotenv/config`, importa `app` de `src/app.js`, lee `process.env.PORT` y llama `app.listen(PORT, ...)`. Verificación manual del implementer (`node index.js` -> "listening on port 3000") consistente con `.env` (`PORT=3000`). OK.

2. "El script 'dev' de package.json usa la bandera nativa --watch"
   - `package.json:9` — `"dev": "node --watch index.js"`. OK (ya existía, correctamente identificado como ya cumplido).

3. "src/app.js exporta la instancia de Express configurada con express.json() y express.static('public')"
   - `src/app.js:4-11` — `express()`, `app.use(express.json())`, `app.use(express.static('public'))`, monta `apiRoutes` en `/api`, `export default app`. OK.

4. "src/routes/api.routes.js define GET /api que responde 200 con { status: 'ok' }"
   - `src/routes/api.routes.js:5-7` — `router.get('/', ...)` responde `res.status(200).json({ status: 'ok' })`, montado en `/api` desde `app.js`, produciendo `GET /api`. OK.

5. "Existe src/routes/api.routes.test.js (node:test) que hace la request a /api montando la app de src/app.js y verifica status 200 y body { status: 'ok' }"
   - `src/routes/api.routes.test.js` — usa `node:test`/`node:assert/strict`, levanta `app.listen(0)` importando `../app.js`, hace `GET /api` con `node:http` nativo, valida `statusCode === 200` y `deepEqual(JSON.parse(body), { status: 'ok' })`, cierra el server en `finally`. OK.

## Arquitectura y convenciones

- `docs/architecture.md`: `src/routes/api.routes.js` solo define el endpoint, cero lógica de negocio, cero SQL. Cumple la capa `routes`. `src/app.js` no contiene lógica de negocio, solo configuración de middlewares/montaje. Ningún archivo fuera del scope importa `pg`. Servidor único en `index.js`/`app.js` sirviendo `public/` desde el mismo proceso (sin segundo servidor). OK.
- `docs/conventions.md`: ESM puro (`import`/`export`) en todos los archivos nuevos, con extensión `.js` explícita en imports relativos (`./app.js`, `./routes/api.routes.js`, `../app.js`). Nombres de archivo en `kebab-case.tipo.js` (`api.routes.js`, `api.routes.test.js`). Test co-ubicado con `node:test` + `node:assert/strict`, sin Jest/Mocha. Sin `console.log` de debug en `src/` (confirmado con grep, 0 resultados); el único `console.log` en `index.js` es informativo de arranque, aceptable. Cero dependencias npm nuevas: usa `express`, `dotenv` (ya en `package.json`) y `node:http` nativo en el test. OK.
- Ajuste de `.env`: renombrar la línea colisionante `PORT=5433` a `PGPORT=5433` es un cambio mínimo y justificado (evita que el `PORT` del servidor HTTP quede pisado por una variable de Postgres mal nombrada), documentado en el informe, y no toca el resto de variables (correctamente delegado a la feature 3). No introduce regresión en la feature 1.

## Ejecución de ./init.sh

Ejecutado directamente:
- Sección 1 (entorno): OK.
- Sección 2 (Postgres): FAIL — `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`. Esperado y aceptado como fuera de scope de la feature 1 (no hay infraestructura Postgres ni la feature 3 que la configura todavía). No es motivo de rechazo según las instrucciones de esta revisión.
- Sección 3 (archivos base del arnés): OK, todos presentes.
- Sección 4 (feature_list.json válido): OK.
- Sección 5 (node --check, sintaxis): OK, sin errores.
- Sección 6 (tests, node:test): OK — 1 test, pass 1, fail 0.
- Exit code global: 1 (únicamente por la sección 2, Postgres), consistente con lo esperado.

`npm test` ejecutado de forma aislada confirma: 1 test (`GET /api responde 200 con { status: "ok" }`), pass 1, fail 0.

## Checkpoints

- C1: [x] — Archivos base del arnés existen (`AGENTS.md`, `init.sh`, `feature_list.json`, `progress/current.md`), los 3 docs existen (`docs/architecture.md`, `docs/conventions.md`, `docs/verification.md`). `./init.sh` no termina en exit 0 global, pero la única causa es la sección de Postgres (feature 3, fuera de scope de la feature 1 según instrucción explícita de esta revisión). Se marca `[x]` en el contexto de esta feature; deberá revisarse nuevamente en el cierre de la feature 3.
- C2: [x] — Una sola feature en `in_progress` (`feature_list.json`, feature 1); `progress/current.md` describe solo la sesión activa (feature 1). Nota: `feature_list.json` sigue con `"status": "in_progress"` para la feature 1 — el leader deberá actualizarlo a `"done"` tras esta aprobación (no es tarea del reviewer editarlo).
- C3: [x] — Dirección de dependencias respetada; ningún archivo fuera de `src/models/` importa `pg` (no existe aún `src/models/`, y ningún archivo de la feature 1 importa `pg`); `api.routes.js` sin lógica de negocio ni SQL; `app.js` sin lógica de negocio; sin `console.log` de debug; cero dependencias npm nuevas.
- C4: [x] — `node --check` pasa sin errores en `src/` e `index.js`; `npm test` muestra 1 test, pass 1, fail 0; el único criterio de acceptance testeable de la feature 1 (`GET /api`) tiene su test explícito en `api.routes.test.js`; no bajó el número de tests (era 0, ahora 1).
- C5: [x] — No hay archivos basura sin trackear relevantes a esta feature (se verificó `ls` de la raíz); `progress/current.md` documenta la sesión; la feature está descrita como completada en el informe del implementer (pendiente de que el leader actualice `feature_list.json` a `done`, acción fuera del scope del implementer/reviewer).

## Cambios requeridos

Ninguno. La feature 1 cumple todos sus criterios de aceptación, respeta arquitectura y convenciones, y las verificaciones de sintaxis y tests están en verde. El único punto pendiente es administrativo (el leader debe marcar la feature 1 como `done` en `feature_list.json`, ya que ni el implementer ni el reviewer tienen permiso para hacerlo).
