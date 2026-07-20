# Review — feature 4 (authentication_flow_and_route_protection)

**Veredicto:** APPROVED

## Contexto de scope acordado

Se confirma con el usuario que no existe todavía tabla/modelo `users` (`src/models/` sigue
vacío). Para esta feature el login valida contra `ADMIN_PASSWORD` fija en `.env` + sufijo de
email `@uca.edu.py`, en vez de consulta real a DB. Esto es una decisión de scope tomada de
antemano, no una desviación del implementer — no se penaliza.

## Verificación de archivos (código real, no solo el informe)

### `src/config/environment.js`
- `ADMIN_PASSWORD` agregada a `REQUIRED_VARS`, al objeto retornado por `validateEnvironment` y
  como named export. Sigue siendo función pura (no lee `process.env` directamente en el body de
  validación), lanza `Error` descriptivo si falta. Cumple `docs/conventions.md`.

### `src/controllers/auth.controller.js`
- Solo compara strings (`email.toLowerCase().endsWith('@uca.edu.py')`, `password ===
  ADMIN_PASSWORD`) y firma JWT con `jsonwebtoken`. Cero SQL, cero `import` de `pg`, cero lógica de
  negocio no trivial → no requiere capa de service intermedia para esta feature acotada. Usa
  `try/catch` + `next(err)` para errores no esperados, delega `errorHandler.js`. Cumple
  `docs/architecture.md` (líneas 14-16, 27, 54-58) y `docs/conventions.md` (línea 17).

### `src/routes/auth.routes.js`
- Solo define `router.post('/login', login)`, sin lógica de negocio ni SQL. Cumple
  `docs/architecture.md` línea 12-13.

### `src/app.js`
- Monta `authRoutes` en `/api/auth`, análogo al patrón ya existente de `apiRoutes` en `/api`.
  Import correcto, sin lógica adicional.

### `public/login.html`
- Formulario Bootstrap 5 responsive (`row.justify-content-center` + columnas
  `col-12 col-sm-8 col-md-6 col-lg-4`), inputs `email`/`password` con `data-testid` en todos los
  elementos interactivos (`login-form`, `login-email`, `login-password`, `login-submit`,
  `login-error`). Carga `<script type="module" src="/shared/js/login.js">`. Cumple criterio de
  aceptación (a) y `docs/conventions.md` línea 33.

### `public/shared/js/login.js`
- Hace `fetch('/api/auth/login', { method: 'POST', ... })`, guarda `data.token` en
  `localStorage` y redirige a `/admin/admin.html` en éxito; muestra error en el `alert` Bootstrap
  (sin `alert()` nativo) en fallo. No importa nada de `src/`. Cumple `docs/conventions.md`
  línea 34-35.

### `public/shared/js/auth.js`
- Exporta `hasToken()`/`requireAuth()`; ejecuta `requireAuth()` al cargar el módulo, redirige a
  `/login.html` si `localStorage.getItem('token')` es falsy. Cumple criterio de aceptación (c).

### `public/admin/admin.html`
- Carga `<script type="module" src="/shared/js/auth.js">` **antes** de
  `<script type="module" src="/admin/js/admin.js">` (líneas 18-19), garantizando que la
  verificación de auth corra antes de cualquier lógica del dashboard.

### `src/controllers/auth.controller.test.js`
- 3 tests `node:test`/`node:assert` reales (levantan `app.listen(0)`, request nativa
  `node:http`), sin mocks: (1) email `@uca.edu.py` + password correcto → 200, token verificable
  con `jwt.verify` y `email` correcto en payload; (2) email fuera de dominio → 401 + `error`; (3)
  password incorrecto → 401 + `error`. Cada criterio de `acceptance` de la feature 4 queda
  ejercido por al menos un test o verificación manual descrita.

## Ejecución independiente

- `./init.sh` ejecutado por el reviewer: **exit code 0** (incluida sección Postgres en verde).
- `npm test` ejecutado de forma aislada: **8 tests, 8 pass, 0 fail** (4 de `environment.test.js` +
  3 nuevos de `auth.controller.test.js` + 1 de `api.routes.test.js`). Sin regresión respecto a la
  feature anterior (subió de 5 a 8, justificado).
- `grep` global de `import ... from 'pg'` en `src/`: único resultado `src/config/db.js` (permitido
  explícitamente por `docs/architecture.md`). Ningún resultado en `public/`.

## Criterios de aceptación (feature 4)

1. `public/login.html` contiene form Bootstrap 5 responsive que hace `fetch()` a
   `POST /api/auth/login` → **cumplido**, verificado en código (`login.html` + `login.js`).
2. `src/controllers/auth.controller.js` firma JWT si el email termina en `@uca.edu.py` y el
   password es válido → **cumplido**, verificado en código y en los 3 tests de
   `auth.controller.test.js`.
3. `public/shared/js/auth.js` intercepta la carga de `admin.html` y redirige a `login.html` si no
   hay token válido en `localStorage` → **cumplido**, verificado en código (`requireAuth()`
   ejecutado al importar el módulo, cargado antes que `admin.js` en `admin.html`); no hay test
   `node:test` de DOM (no exigido por `docs/conventions.md`/`docs/verification.md` para este tipo
   de lógica de frontend sin extraer).

## Checkpoints

- C1: [x] Arnés completo (`AGENTS.md`, `init.sh`, `feature_list.json`, `progress/current.md`,
      los 3 docs); `./init.sh` exit 0.
- C2: [x] Una sola feature en `in_progress` (id 4); `progress/current.md` describe solo la
      sesión activa.
- C3: [x] Dirección de dependencias respetada; único archivo fuera de `src/models/` que importa
      `pg` es `src/config/db.js` (permitido por feature 3); sin lógica de negocio no trivial en
      `auth.controller.js`; sin SQL en routes; `public/` solo usa `fetch()`/`localStorage`, nunca
      importa `src/`; cero dependencias npm nuevas (`jsonwebtoken` ya declarada); sin
      `console.log` de debug.
- C4: [x] `node --check` sin errores; `npm test` con 8 tests, todos verdes; cada criterio de
      `acceptance` tiene test o verificación manual documentada; el número de tests subió de 5 a
      8 (justificado, sin bajar).
- C5: [x] Sin archivos basura detectados; informe de implementación presente en
      `progress/impl_authentication_flow_and_route_protection.md`; feature aún en `in_progress`
      en `feature_list.json` a la espera de que el líder la cierre (correcto, el implementer no
      la marcó `done`). `progress/history.md` no tiene aún entrada de esta sesión — pendiente de
      que el líder la agregue al cerrar, consistente con el flujo de las features anteriores.

## Cambios requeridos

Ninguno.
