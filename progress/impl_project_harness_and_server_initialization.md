# Informe — feature 1: project_harness_and_server_initialization

## Archivos tocados / creados

- `index.js` (nuevo) — punto de entrada raíz. Importa `dotenv/config`, importa
  la app de `src/app.js`, lee `process.env.PORT` y llama a `app.listen(PORT, ...)`.
- `src/app.js` (nuevo) — crea la instancia de Express, aplica
  `express.json()` y `express.static('public')`, monta `apiRoutes` en `/api`,
  y hace `export default app`.
- `src/routes/api.routes.js` (nuevo) — `Router` de Express con
  `GET /` (resuelto como `GET /api` al montarse en `app.js`) que responde
  `res.status(200).json({ status: 'ok' })`.
- `src/routes/api.routes.test.js` (nuevo) — test con `node:test` que levanta
  `app.listen(0)` (puerto efímero), usa el módulo nativo `http` para hacer
  `GET /api` y valida `statusCode === 200` y body `{ status: 'ok' }`. No se
  agregó ninguna dependencia nueva (no supertest); solo `node:http` nativo.
- `.env` (existente, corregido mínimamente) — el archivo `.env` ya presente
  en el repo tenía un `PORT` duplicado (`PORT=3000` seguido más abajo de
  `PORT=5433` en lo que parece ser una sección de variables de Postgres con
  nombres no estándar: `HOST`, `PORT`, `USER`, `PASSWORD`, `DATABASE` en vez
  de `PGHOST`/`PGPORT`/`PGUSER`/`PGPASSWORD`/`PGDATABASE` de `.env.example`).
  Esa segunda línea `PORT=5433` sobreescribía el `PORT=3000` esperado por el
  servidor HTTP y hacía que `index.js` escuchara en el puerto 5433 en lugar
  de 3000. Se renombró esa única línea a `PGPORT=5433` para eliminar la
  colisión de nombre, **sin tocar el resto de las variables** (no son scope
  de la feature 1; la feature 3 se encargará de la configuración de Postgres
  en `src/config/environment.js`). No se creó el `.env` desde cero porque ya
  existía.

No se modificó `package.json`: el script `"dev": "node --watch index.js"` ya
estaba presente y correcto según lo pedido en `acceptance`.

## Resumen de tests añadidos

`src/routes/api.routes.test.js`:
- Un solo test (`node:test`) que:
  1. Levanta la app exportada por `src/app.js` en un puerto efímero
     (`app.listen(0)`).
  2. Hace `GET http://127.0.0.1:<port>/api` con el módulo nativo `http`.
  3. Verifica `statusCode === 200`.
  4. Verifica `JSON.parse(body)` es deep-equal a `{ status: 'ok' }`.
  5. Cierra el server en un `finally`.

Cubre el criterio de aceptación:
> "Existe src/routes/api.routes.test.js (node:test) que hace la request a
> /api montando la app de src/app.js y verifica status 200 y body
> { status: 'ok' }".

## Verificación manual del servidor

```
$ node index.js
LabControl server listening on port 3000

$ curl -s -i http://127.0.0.1:3000/api
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
{"status":"ok"}
```

## Salida de `node --test src/**/*.test.js` (equivalente a `npm test`)

```
✔ GET /api responde 200 con { status: "ok" } (29.5072ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 369.328
```

## Salida de `./init.sh`

Secciones 1, 3, 4, 5 y 6 (entorno, archivos base del arnés,
`feature_list.json` válido, `node --check` de sintaxis, y `npm test`) pasan
en verde:

```
── 1. Verificando entorno ─────────────────────────────
[OK]    node -> v24.15.0
[OK]    npm -> 11.12.1
[OK]    Versión de Node compatible
[OK]    node_modules presente
[OK]    Existe .env

── 3. Verificando archivos base del arnés ──────────────
[OK]    Existe AGENTS.md
[OK]    Existe feature_list.json
[OK]    Existe progress/current.md
[OK]    Existe docs/architecture.md
[OK]    Existe docs/conventions.md
[OK]    Existe docs/verification.md
[OK]    Existe CHECKPOINTS.md

── 4. Validando feature_list.json ──────────────────────
[OK]    feature_list.json válido (3 features)

── 5. Chequeo de sintaxis (node --check) ───────────────
[OK]    Sin errores de sintaxis en src/ e index.js

── 6. Tests (node:test) ────────────────────────────────
[OK]
```

La **única sección roja** es la 2 (conexión a Postgres):

```
── 2. Verificando conexión a Postgres ──────────────────
[FAIL]  No se pudo conectar a Postgres: SASL: SCRAM-SERVER-FIRST-MESSAGE:
        client password must be a string
[FAIL]  Postgres no accesible — revisa /tmp/labcontrol_pg.log y las
        variables PG* en .env
```

Esto ocurre porque `.env` no define `PGHOST`/`PGUSER`/`PGPASSWORD`/
`PGDATABASE` con los nombres esperados por `init.sh` (usa `HOST`, `USER`,
`PASSWORD`, `DATABASE` sin prefijo `PG`, y no hay una instancia de Postgres
corriendo en este entorno). Esta sección es responsabilidad de la **feature
3** (`database_infrastructure_connection`), no de la feature 1, que no toca
la base de datos. El exit code global de `./init.sh` es distinto de 0 debido
únicamente a esta sección, tal como se esperaba según las instrucciones de
la tarea.

## Notas de diseño

- `api.routes.js` define `router.get('/', ...)` y se monta con
  `app.use('/api', apiRoutes)` en `app.js`, de forma que el endpoint final
  expuesto es `GET /api`, cumpliendo el acceptance criterion tal cual está
  redactado y dejando espacio para agregar más rutas bajo `/api/*` en el
  futuro sin reestructurar.
- Sin lógica de negocio en la ruta (cumple `docs/architecture.md`: routes
  solo define endpoints).
- ESM puro en todos los archivos nuevos (`import`/`export`, extensión `.js`
  explícita en imports relativos), sin `require`, sin `console.log` de debug
  (el único `console.log` en `index.js` es informativo de arranque del
  servidor, no debug).
- Cero dependencias npm nuevas: se usó `express` (ya existente) y `dotenv`
  (ya en `package.json`) para `index.js`; el test usa `node:http` nativo.
