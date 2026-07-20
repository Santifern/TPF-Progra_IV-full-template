# Informe — feature 4: authentication_flow_and_route_protection

## Decisión ya acordada con el usuario

No existe todavía tabla/modelo de `users` (`src/models/` está vacío; es scope de una feature
futura). Para esta feature, el login valida contra una password de prueba fija leída de `.env`
(`ADMIN_PASSWORD`), combinada con el chequeo de dominio `@uca.edu.py` en el email. Si ambos
coinciden, se firma un JWT con `jsonwebtoken` usando `JWT_SECRET`.

## Archivos tocados / creados

- **`src/config/environment.js`** (modificado): se agregó `ADMIN_PASSWORD` a `REQUIRED_VARS`, al
  objeto retornado por `validateEnvironment` y como nuevo named export `ADMIN_PASSWORD`. Sigue
  lanzando `Error` descriptivo si falta.
- **`src/config/environment.test.js`** (modificado): el fixture `validEnv` incluye ahora
  `ADMIN_PASSWORD: 'testpassword123'` para que los tests existentes sigan pasando con la nueva
  variable requerida.
- **`.env`** (modificado): se agregó `ADMIN_PASSWORD=testpassword123`.
- **`.env.example`** (modificado): se agregó `ADMIN_PASSWORD=changeme`.
- **`src/controllers/auth.controller.js`** (nuevo): exporta `login(req, res, next)`. Valida que
  `email` termine en `@uca.edu.py` (case-insensitive) y que `password === ADMIN_PASSWORD`. Si no
  matchean, responde `401` con `{ error: 'Credenciales inválidas.' }`. Si matchean, firma un JWT
  (`jwt.sign({ email }, JWT_SECRET, { expiresIn: '2h' })`) y responde `200` con `{ token }`. Cero
  SQL, cero import de `pg`, cero lógica de negocio compleja (delega comparación simple, sin
  service intermedio ya que no hay lógica de negocio no trivial que justifique una capa de
  service para esta feature — solo comparación de strings).
- **`src/routes/auth.routes.js`** (nuevo): define `POST /login` delegando a `login` del
  controller. Cero lógica de negocio en la ruta, siguiendo el patrón de `api.routes.js`.
- **`src/app.js`** (modificado): se importa `authRoutes` y se monta con
  `app.use('/api/auth', authRoutes)`, análogo al montaje de `apiRoutes` en `/api`.
- **`src/controllers/auth.controller.test.js`** (nuevo): 3 tests `node:test` que levantan la app
  con `app.listen(0)` (mismo patrón que `api.routes.test.js`) y hacen `POST` reales con
  `node:http`:
  1. Email `@uca.edu.py` + password correcto → `200`, token presente y decodificable con
     `jwt.verify(token, JWT_SECRET)`, con `email` correcto en el payload.
  2. Email que no termina en `@uca.edu.py` → `401` con `error` en el body.
  3. Password incorrecto → `401` con `error` en el body.
- **`public/login.html`** (modificado): se agregó un formulario Bootstrap 5 responsive
  (`div.row.justify-content-center` + columnas `col-12 col-sm-8 col-md-6 col-lg-4`) con inputs
  `email`/`password` (`data-testid` en los elementos interactivos), botón submit, y un
  `<div id="login-error">` (alert Bootstrap oculto por defecto) para mostrar errores sin
  `alert()` nativo. Se agregó `<script type="module" src="/shared/js/login.js">`.
- **`public/shared/js/login.js`** (nuevo): maneja el `submit` del formulario, hace
  `fetch('/api/auth/login', { method: 'POST', headers: {...}, body: JSON.stringify({email,
  password}) })`. Si `response.ok`, guarda `data.token` en `localStorage.setItem('token', ...)` y
  redirige a `/admin/admin.html`. Si falla, muestra el mensaje de error del body (o uno genérico)
  en el `alert` Bootstrap, sin usar `alert()` nativo.
- **`public/shared/js/auth.js`** (nuevo): exporta `hasToken()` y `requireAuth()` (funciones puras
  fácilmente testeables si se requiriera en el futuro, aunque `docs/verification.md` no exige
  test runner de DOM). Al cargarse el módulo, ejecuta `requireAuth()` inmediatamente:
  si `localStorage.getItem('token')` es falsy, hace `window.location.href = '/login.html'`. No
  valida la firma del JWT (el cliente no tiene el secret) — solo la presencia del token, tal como
  se especificó.
- **`public/admin/admin.html`** (modificado): se agregó
  `<script type="module" src="/shared/js/auth.js"></script>` **antes** de
  `<script type="module" src="/admin/js/admin.js"></script>`, para que la verificación de
  autenticación/redirección ocurra antes de que se ejecute cualquier lógica del dashboard.

No se tocaron `src/models/`, ningún archivo de `src/services/`, ni se agregaron dependencias npm
nuevas (`jsonwebtoken` ya estaba en `package.json` desde el arnés inicial).

## Resumen de tests

```
> labcontrol@0.1.0 test
> node --test src/**/*.test.js

✔ validateEnvironment retorna las variables validadas si todas están presentes (1.9879ms)
✔ validateEnvironment lanza un Error si falta una variable requerida (0.9686ms)
✔ validateEnvironment lanza un Error si una variable requerida está vacía (0.2898ms)
✔ validateEnvironment lista todas las variables faltantes en el mensaje (0.3847ms)
✔ POST /api/auth/login firma un JWT válido para email @uca.edu.py y password correcto (44.5047ms)
✔ POST /api/auth/login rechaza un email que no termina en @uca.edu.py (7.4819ms)
✔ POST /api/auth/login rechaza un password incorrecto (5.9787ms)
✔ GET /api responde 200 con { status: "ok" } (30.1624ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 482.6452
```

8 tests totales (subieron de 5 a 8: +3 nuevos de `auth.controller.test.js`), todos verdes.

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
[OK]    feature_list.json válido (9 features)

── 5. Chequeo de sintaxis (node --check) ───────────────
[OK]    Sin errores de sintaxis en src/ e index.js

── 6. Tests (node:test) ────────────────────────────────
[OK]

── 7. Resumen ──────────────────────────────────────────
[OK]    Entorno listo. Puedes empezar a trabajar.
```

Exit code: `0`.

## Verificación manual (endpoints y frontend)

Se levantó el servidor real (`npm start`) contra el `.env` con `ADMIN_PASSWORD=testpassword123` y
se ejecutaron los siguientes `curl`:

1. Login válido:
   ```
   curl -s -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@uca.edu.py","password":"testpassword123"}'
   ```
   Respuesta: `{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...<firma>"}` (JWT válido, HTTP 200).

2. Login con email fuera de dominio:
   ```
   curl -s -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@gmail.com","password":"testpassword123"}'
   ```
   Respuesta: `{"error":"Credenciales inválidas."}` (HTTP 401).

3. `GET /login.html` → `200` (el archivo sirve correctamente el formulario nuevo).

Verificación manual del flujo de frontend (según `docs/verification.md`, sin test runner de DOM
en este proyecto): se inspeccionó visualmente que `public/login.html` renderiza un formulario
Bootstrap con inputs de email/password y botón submit; el script `public/shared/js/login.js`
intercepta el `submit`, llama a `fetch()` y, en caso de éxito, guardaría el token en
`localStorage` y redirigiría a `/admin/admin.html` (lógica idéntica a la usada en la prueba
`curl` exitosa, que confirma que el backend responde el token esperado). Se revisó también que
`public/admin/admin.html` carga `shared/js/auth.js` antes de `admin/js/admin.js`, y que
`auth.js` ejecuta `requireAuth()` al importarse, redirigiendo a `/login.html` si
`localStorage.getItem('token')` es falsy (verificado leyendo el código; no hay lógica de negocio
adicional que amerite extraer a una función pura testeable más allá de `hasToken()`/
`requireAuth()`, ya exportadas).

## Cumplimiento de `docs/architecture.md` y `docs/conventions.md`

- `src/routes/auth.routes.js` no contiene lógica de negocio, solo delega al controller (igual que
  `api.routes.js`).
- `src/controllers/auth.controller.js` no importa `pg` ni ejecuta SQL; solo compara strings y
  firma JWT. No se creó un service intermedio porque no hay lógica de negocio no trivial que
  gestionar (la comparación de password fija y el chequeo de sufijo de email son triviales) —
  cuando exista la tabla `users` (feature futura), esa lógica sí debería migrar a un
  `auth.service.js` + `user.model.js`.
- Ningún archivo fuera de `src/models/`/`src/config/db.js` importa `pg`: se verificó que
  `auth.controller.js` y `auth.routes.js` no tienen ningún `import` de `pg`.
- `public/shared/js/login.js` y `public/shared/js/auth.js` solo usan `fetch()`/`localStorage`;
  no importan nada de `src/`.
- ESM puro en todos los archivos nuevos (`import`/`export`, sin `require`).
- Nombres de archivo en `kebab-case.tipo.js` (`auth.controller.js`, `auth.routes.js`,
  `auth.controller.test.js`).
- Cero dependencias npm nuevas (`jsonwebtoken` ya estaba declarada).
- Cero `console.log` de debug agregado.

## Estado

Feature 4 lista para revisión. No se marcó `done` en `feature_list.json` — corresponde al líder
lanzar el `reviewer`.
