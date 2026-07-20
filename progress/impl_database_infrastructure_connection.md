# Informe — feature 3: database_infrastructure_connection

## Archivos tocados / creados

- **`.env`** (modificado): renombradas las variables de `DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_NAME`
  a la convención `PG*` (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`), apuntando a la
  instancia real de Postgres en `localhost:5433`, usuario `postgres`, password `ADMIN`, base
  `TPF-info_iv`. Se eliminaron las líneas viejas y las comentadas de residuo. `PORT=3000` y
  `JWT_SECRET=changeit` quedaron sin cambios.
- **`src/config/environment.js`** (nuevo): hace `import 'dotenv/config'` para cargar `.env`. Exporta
  la función pura `validateEnvironment(env)` que valida la presencia de `PORT`, `PGHOST`, `PGPORT`,
  `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `JWT_SECRET` en un objeto arbitrario (sin mutar
  `process.env`), lanzando un `Error` descriptivo listando las variables faltantes. Luego valida
  `process.env` real y expone named exports (`PORT`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`,
  `PGDATABASE`, `JWT_SECRET`) ya validados.
- **`src/config/db.js`** (nuevo): crea un `pg.Pool` con los valores de `environment.js` y lo exporta
  como default, además de una función `getPool()`. Único archivo (junto a `environment.js`) fuera de
  `src/models/` que importa `pg`, respetando `docs/architecture.md`.
- **`index.js`** (modificado): ya no importa `dotenv/config` directamente (delegado a
  `environment.js`); ahora importa `PORT` desde `src/config/environment.js` y el `pool` desde
  `src/config/db.js`. Antes de `app.listen`, ejecuta `await pool.query('SELECT 1')` dentro de un
  `try/catch`; si falla, hace `console.error` de un mensaje claro (`No se pudo conectar a la base de
  datos Postgres: <mensaje>`) y `process.exit(1)`, sin llegar a escuchar el puerto. Si la conexión es
  exitosa, procede a `app.listen(...)` como en la feature 1.
- **`src/config/environment.test.js`** (nuevo): 4 tests con `node:test` que ejercen
  `validateEnvironment` de forma aislada (sin mutar `process.env` global):
  1. Retorna las variables validadas si el entorno simulado está completo.
  2. Lanza `Error` si falta `PGPASSWORD` (verifica mensaje con el nombre de la variable).
  3. Lanza `Error` si una variable requerida está vacía (`JWT_SECRET: ''`).
  4. Lista todas las variables faltantes en el mensaje cuando el entorno está vacío.

No se tocaron controllers/services/routes ni `package.json` (sin dependencias npm nuevas: `pg` y
`dotenv` ya estaban declaradas).

## Resumen de tests

```
> labcontrol@0.1.0 test
> node --test src/**/*.test.js

✔ validateEnvironment retorna las variables validadas si todas están presentes (4.1051ms)
✔ validateEnvironment lanza un Error si falta una variable requerida (1.66ms)
✔ validateEnvironment lanza un Error si una variable requerida está vacía (0.691ms)
✔ validateEnvironment lista todas las variables faltantes en el mensaje (0.5791ms)
✔ GET /api responde 200 con { status: "ok" } (52.1457ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 665.2222
```

## Salida completa de `./init.sh` (exit 0)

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
[OK]    feature_list.json válido (3 features)

── 5. Chequeo de sintaxis (node --check) ───────────────
[OK]    Sin errores de sintaxis en src/ e index.js

── 6. Tests (node:test) ────────────────────────────────
[OK]

── 7. Resumen ──────────────────────────────────────────
[OK]    Entorno listo. Puedes empezar a trabajar.
```

Exit code confirmado: `0` (`EXIT_CODE=$?` tras la corrida imprimió `0`).

## Verificación manual: arranque exitoso

Comando: `node index.js` (usando el `.env` real con credenciales correctas).

Salida:
```
LabControl server listening on port 3000
```

Esto confirma que `pool.query('SELECT 1')` se ejecutó y tuvo éxito antes de que se imprimiera el
mensaje de `app.listen`, ya que el flujo en `index.js` es secuencial: `await pool.query(...)` debe
resolver antes de llegar a la línea `app.listen(...)`.

## Verificación manual: fallo controlado (credenciales incorrectas)

Se simuló un fallo de conexión inyectando `PGPASSWORD=wrongpass` como variable de entorno de proceso
(sin modificar el `.env` real en disco, que permaneció con `PGPASSWORD=ADMIN` en todo momento — se
verificó releyendo el archivo después de la prueba).

Comando:
```
PGPASSWORD=wrongpass node index.js
```

Salida:
```
No se pudo conectar a la base de datos Postgres: la autentificación password falló para el usuario «postgres»
EXIT_CODE=1
```

Se confirma:
- Mensaje de error claro y controlado (sin stack trace crudo de una promesa rechazada sin manejar).
- El proceso termina con `process.exit(1)` (código de salida distinto de 0).
- El servidor **no** llega a escuchar el puerto (no aparece el mensaje `LabControl server listening...`).

Nota técnica: se confirmó que `dotenv` (usado dentro de `environment.js` vía `import 'dotenv/config'`)
no sobreescribe variables ya presentes en `process.env` por defecto, por lo que inyectar
`PGPASSWORD=wrongpass` en el entorno del proceso antes de arrancar `node index.js` efectivamente
sobreescribe el valor leído de `.env`, permitiendo simular el fallo sin tocar el archivo real.

## Cumplimiento de `docs/architecture.md`

- Los únicos archivos que importan `pg` son `src/config/db.js` (y transitivamente `environment.js`
  no importa `pg`, solo `dotenv`). Ningún controller/service/route importa `pg` (no existen aún, pero
  no se violó la regla).
- `index.js` no contiene lógica de negocio ni SQL directo; delega a `pool.query('SELECT 1')` solo
  como chequeo de salud de arranque.

## Estado

Feature 3 lista para revisión. No se marcó `done` — corresponde al líder lanzar el `reviewer`.
