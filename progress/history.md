# Bitácora (append-only)

> Una entrada por sesión cerrada. NUNCA se borra ni se reescribe lo anterior;
> solo se añade al final. Es el diario de bordo del proyecto.

---

## 2026-07-17 — Bootstrap del arnés (LabControl)

- Arnés adaptado desde un proyecto Angular anterior (calculadora, sin código
  real implementado) a un stack Node + Express + Postgres + frontend estático.
- Montado: `package.json` (ESM, express/pg/jsonwebtoken/dotenv), `.env.example`,
  estructura de carpetas (`src/{config,controllers,middlewares,routes,services,models}/`,
  `public/{admin,client,shared}/`), `docs/` (architecture, conventions,
  verification) reescritos para la capa routes→controllers→services→models→pg,
  `CHECKPOINTS.md` actualizado, `init.sh` (entorno + conexión Postgres +
  sintaxis `node --check` + `node --test`).
- `feature_list.json` reseteado a un placeholder; pendiente cargar las
  features reales del proyecto.
- Pendiente al cerrar: sin features cargadas todavía. Antes de lanzar el
  bucle líder→implementer→reviewer, completar `feature_list.json` y crear un
  `.env` real (no versionado) a partir de `.env.example`.

---

## 2026-07-18 — Feature 1: project_harness_and_server_initialization (DONE)

- Bucle líder→implementer→reviewer sobre la feature 1.
- Implementer creó `index.js` (arranque del servidor, lee `PORT` de `.env`),
  `src/app.js` (instancia de Express con `express.json()` +
  `express.static('public')`, monta `api.routes.js` en `/api`),
  `src/routes/api.routes.js` (`GET /api` -> 200 `{status:'ok'}`) y
  `src/routes/api.routes.test.js` (`node:test`, levanta la app en puerto
  efímero, request nativa con `node:http`).
- Corrigió una colisión de nombre en `.env` (`PORT=5433` duplicado, sin
  prefijo `PG`, pisaba el `PORT` del servidor HTTP) renombrándola a
  `PGPORT=5433`, sin tocar el resto de variables (scope de la feature 3).
- Reviewer aprobó: acceptance criteria verificados uno a uno contra el
  código, arquitectura y convenciones respetadas, `node --check` y
  `node --test` en verde (1 test, pass 1). La sección de Postgres de
  `./init.sh` sigue en rojo por diseño — es scope de la feature 3, no de
  esta feature.
- Informes: `progress/impl_project_harness_and_server_initialization.md`,
  `progress/review_project_harness_and_server_initialization.md`.
- Siguiente: feature 2 (`static_frontend_skeleton_layout`).

---

## 2026-07-18 — Feature 2: static_frontend_skeleton_layout (DONE)

- Bucle líder→implementer→reviewer sobre la feature 2.
- Implementer creó `public/login.html` (HTML5 + CDN Bootstrap 5 CSS),
  `public/client/index.html` (contenedor `data-testid="calendar-container"`
  vacío para FullCalendar), `public/admin/admin.html` (HTML5 +
  `<script type="module" src="/admin/js/admin.js">`), y
  `public/admin/js/admin.js` (placeholder ESM sin lógica).
- Verificación manual (curl) de las 3 rutas HTML devolviendo 200, servidas
  por `express.static('public')` ya montado en la feature 1; sin tests
  `node:test` nuevos (no aplica, son archivos estáticos sin lógica).
- Reviewer reprodujo la verificación manual de forma independiente
  (incluyendo un chequeo extra de `admin/js/admin.js`), confirmó
  arquitectura/convenciones respetadas y cero regresión (`npm test` sigue en
  1 test, pass 1).
- Informes: `progress/impl_static_frontend_skeleton_layout.md`,
  `progress/review_static_frontend_skeleton_layout.md`.
- Siguiente: feature 3 (`database_infrastructure_connection`).

---

## 2026-07-18 — Feature 3: database_infrastructure_connection (DONE)

- Bucle líder→implementer→reviewer sobre la feature 3.
- Antes de implementar, se corrigió `.env`: tenía variables no estándar
  (`DB_HOST`/`DB_PORT`/`DB_USERNAME`/`DB_PASSWORD`/`DB_NAME`, apuntando a
  `localhost:5433`) en vez de la convención `PG*` que usa el arnés. Se
  confirmó con `psql` que esa instancia de Postgres (`postgres`/`ADMIN`/
  `TPF-info_iv` en el puerto 5433) está viva y aceptando conexiones antes de
  lanzar al implementer, y se renombraron las variables a `PGHOST`,
  `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, eliminando los residuos
  viejos.
- Implementer creó `src/config/environment.js` (`validateEnvironment(env)`
  puro, sin mutar `process.env`, named exports validados; lanza Error
  descriptivo si falta alguna variable), `src/config/db.js` (`pg.Pool` +
  `getPool()`, único archivo junto a `environment.js` que importa `pg`), y
  modificó `index.js` para verificar conexión (`pool.query('SELECT 1')`)
  antes de `app.listen`, con fallo controlado (`console.error` + 
  `process.exit(1)`) si la conexión falla.
- `src/config/environment.test.js` (4 tests nuevos, node:test) cubre: caso
  válido, variable faltante, variable vacía, listado completo de faltantes.
- Verificación manual: arranque exitoso contra Postgres real, y fallo
  controlado simulado inyectando `PGPASSWORD` incorrecta en el entorno del
  proceso (sin tocar el `.env` real) — exit code 1, mensaje claro, sin stack
  trace crudo, sin abrir el puerto.
- **Primera vez que `./init.sh` da exit 0 completo**, incluida la sección de
  Postgres. Confirmado de forma independiente por el reviewer y por el líder
  al cerrar la sesión (no solo por el informe del implementer).
- `npm test`: 5 tests, 5 pass, 0 fail (1 de feature 1 + 4 nuevos), sin
  regresión.
- Informes: `progress/impl_database_infrastructure_connection.md`,
  `progress/review_database_infrastructure_connection.md`.
- Siguiente: no hay más features en `feature_list.json`; el arnés está en
  verde de punta a punta. Pendiente: cargar la siguiente tanda de features
  del proyecto real (auth, labs, reservations, overlap, etc. — ver
  `src/controllers/`, `src/services/`, `src/models/` que aún están vacíos).

---

## 2026-07-19 — Features 4-9 cargadas; Feature 4: authentication_flow_and_route_protection (DONE)

- Se cargaron 6 features nuevas a `feature_list.json` (ids 4-9): auth, labs CRUD,
  calendario de reservas, overlap/reglas de negocio, notificaciones por email,
  dashboard de analíticas. Todas en `pending` salvo la 4.
- Bucle líder→implementer→reviewer sobre la feature 4
  (`authentication_flow_and_route_protection`).
- Decisión de scope acordada con el usuario antes de implementar: no existe
  tabla/modelo `users` todavía (`src/models/` sigue vacío); para esta feature
  el login valida contra `ADMIN_PASSWORD` fija en `.env` + sufijo de email
  `@uca.edu.py`, en vez de consulta real a la base de datos. Una tabla `users`
  real queda como scope de una feature futura.
- Implementer creó `src/controllers/auth.controller.js` (firma JWT con
  `jsonwebtoken`/`JWT_SECRET` si el email termina en `@uca.edu.py` y el
  password matchea `ADMIN_PASSWORD`; 401 si no), `src/routes/auth.routes.js`
  (`POST /api/auth/login`, montada en `/api/auth` en `src/app.js`),
  `public/shared/js/login.js` (fetch al endpoint, guarda token en
  `localStorage`, redirige a `/admin/admin.html`), `public/shared/js/auth.js`
  (`requireAuth()`/`hasToken()`, redirige a `/login.html` si no hay token,
  cargado en `admin.html` antes que `admin.js`), formulario Bootstrap 5 real en
  `public/login.html`, y `src/controllers/auth.controller.test.js` (3 tests
  nuevos: login válido, email fuera de dominio, password incorrecta).
  `ADMIN_PASSWORD` se agregó a `environment.js`/`.env`/`.env.example`. Sin
  dependencias npm nuevas (`jsonwebtoken` ya estaba declarada).
- Reviewer aprobó: los 3 criterios de aceptación verificados contra el código
  real (no solo el informe), `./init.sh` exit 0 (incluida Postgres),
  `npm test` 8/8 sin regresión (subió de 5 a 8), grep confirmó que ningún
  archivo nuevo fuera de `src/models/`/`src/config/db.js` importa `pg`,
  checkpoints C1-C5 en verde.
- Informes: `progress/impl_authentication_flow_and_route_protection.md`,
  `progress/review_authentication_flow_and_route_protection.md`.
- Siguiente: feature 5 (`laboratory_crud_endpoints_and_views`) — requerirá
  agregar `zod` como dependencia nueva (ya confirmado con el usuario).

---

## 2026-07-19 — Feature 5: laboratory_crud_endpoints_and_views (DONE)

- Bucle líder→implementer→reviewer sobre la feature 5.
- Decisión de scope: no hay framework de migraciones; la tabla `labs`
  (`id`, `name`, `block`, `capacity`) se crea de forma lazy/idempotente
  (`CREATE TABLE IF NOT EXISTS`, memoizada) desde `src/models/lab.model.js`
  en vez de un script de migración separado.
- Implementer creó la capa completa routes→controllers→services→models→pg
  para labs: `src/models/lab.model.js` (único archivo de la feature que
  importa `pg`, vía `db.js`), `src/services/lab.service.js`,
  `src/schemas/lab.schema.js` (Zod: name/block/capacity requeridos),
  `src/middlewares/validate.middleware.js` (factory `validate(schema)`, 400
  con detalle de errores Zod si falla), `src/controllers/lab.controller.js`,
  `src/routes/labs.routes.js` (GET/GET:id/POST/PUT/DELETE, montada en
  `/api/labs` en `src/app.js`). Frontend: tabla + formulario de alta en
  `public/admin/admin.html`, `public/admin/js/admin.js` con `loadLabs()`
  (fetch + template literals) y `handleLabFormSubmit()` (POST). Dependencia
  nueva `zod` agregada a `package.json` (ya acordada).
  Tests: `src/middlewares/validate.middleware.test.js` (4 tests sin DB) y
  `src/routes/labs.routes.test.js` (1 raíz + 6 subtests contra Postgres real,
  con limpieza de datos de prueba con prefijo `__test_lab__` en el `finally`).
- Reviewer aprobó: los 3 criterios de aceptación verificados contra el
  código real, `./init.sh` exit 0, `npm test` 19/19 sin regresión (subió de
  8 a 19), grep confirmó que solo `src/config/db.js` importa `pg` en todo
  `src/`, verificación independiente de que la tabla `labs` queda vacía
  tras los tests (`SELECT COUNT(*) FROM labs` → 0), checkpoints C1-C5 en
  verde.
- Informes: `progress/impl_laboratory_crud_endpoints_and_views.md`,
  `progress/review_laboratory_crud_endpoints_and_views.md`.
- Siguiente: feature 6 (`interactive_reservation_calendar_client`).

---

## 2026-07-19 — Feature 6: interactive_reservation_calendar_client (DONE)

- Bucle líder→implementer→reviewer sobre la feature 6.
- Decisión de scope acordada con el usuario antes de implementar: tabla
  `reservations` nueva (`id`, `lab_id` FK a `labs.id`, `requester_email`,
  `start_time`, `end_time`, `status` default `'confirmed'`), creada de forma
  lazy/idempotente igual que `labs` en la feature 5. Esta feature es
  explícitamente solo el listado (GET) y la vista de calendario del
  cliente — el POST con validación de overlap queda para la feature 7
  (no implementado a propósito: sin `router.post` en `reservations.routes.js`,
  sin `overlap.service.js`, modal Bootstrap sin listener de submit conectado).
- Implementer creó `src/models/reservation.model.js` (único archivo de la
  feature que importa `pg`, expone `findAll()` usado y `create()` dejado
  listo pero sin exponer para la feature 7), `src/services/reservation.service.js`,
  `src/controllers/reservation.controller.js`, `src/routes/reservations.routes.js`
  (`GET /`, montada en `/api/reservations`). Frontend:
  `public/client/js/calendar.js` inicializa FullCalendar.js (CDN, vista
  `timeGridWeek`) sobre el contenedor de la feature 2, hace fetch automático
  a `/api/reservations` para pintar eventos, y abre un modal Bootstrap
  (`#reservation-modal`, CDN de Bootstrap JS bundle) al hacer click/seleccionar
  un slot vacío. FullCalendar y Bootstrap JS se traen por `<script>` CDN, cero
  dependencias npm nuevas.
  Tests: `src/routes/reservations.routes.test.js` (2 subtests contra Postgres
  real, con limpieza de datos de prueba `__test_reservation__` en el `finally`).
- Reviewer aprobó: los 3 criterios de aceptación verificados contra el
  código real, `./init.sh` exit 0, `npm test` 22/22 sin regresión (subió de
  20 a 22), grep confirmó que solo `src/config/db.js` importa `pg`, confirmó
  ausencia deliberada de POST/overlap para esta feature, verificación
  independiente de que `reservations` y `labs` quedan sin residuos de test
  tras `npm test`, checkpoints C1-C5 en verde.
- Informes: `progress/impl_interactive_reservation_calendar_client.md`,
  `progress/review_interactive_reservation_calendar_client.md`.
- Siguiente: feature 7 (`reservation_business_rules_and_overlap_validation`)
  — implementará el POST real de reservas, `overlap.service.js` y la
  conexión del submit del modal del calendario.

---

## 2026-07-19 — Feature 7: reservation_business_rules_and_overlap_validation (DONE)

- Bucle líder→implementer→reviewer sobre la feature 7.
- La query SQL de overlap vive en `src/models/reservation.model.js#findOverlapping()`
  (no en el service), respetando la regla dura de que solo los models importan `pg`;
  `src/services/overlap.service.js` solo invoca al model.
- Implementer agregó `create()` en `reservation.controller.js` (rechaza fin de semana
  con 409, ejecuta `overlap.service.js` y rechaza con 409 si hay solapamiento, si no
  persiste vía `reservation.service.js`/model), `src/schemas/reservation.schema.js`
  (Zod, reutilizando `validate.middleware.js`), `POST /` en `reservations.routes.js`, y
  conectó el submit del modal en `calendar.js` (fetch POST real, refresca el calendario
  con `refetchEvents()` en éxito, muestra error en `#reservation-form-error` en 400/409).
- **Hallazgo importante del reviewer (no bloqueante, revisado a fondo):** el frontend
  (`calendar.js`) manda `start_time`/`end_time` como string naive de `datetime-local`
  (sin sufijo `Z`, sin offset), no como ISO con `Z` como asumían los tests automatizados
  ni como explicaba el informe del implementer. `z.coerce.date()` interpreta ese string
  naive como hora *local del proceso Node*. El reviewer hizo una prueba manual end-to-end
  con el formato real del frontend y confirmó que el 409 de overlap se dispara
  correctamente — pero **solo porque la zona horaria del proceso Node coincide con la
  zona horaria de la sesión de Postgres (`America/Asuncion` en ambos)**, no por una
  garantía de código. Es un acoplamiento implícito entre TZ de Node y TZ de Postgres, no
  reforzado por código: si algún entorno futuro corre Node en otra TZ (p. ej. un deploy
  en UTC), la detección de solapamiento podría romperse silenciosamente. El reviewer
  documentó esto como recomendación no bloqueante, no como defecto de esta feature.
- Reviewer aprobó (APPROVED): 3 criterios de aceptación verificados contra el código
  real y con una prueba manual propia usando el formato exacto que manda el frontend
  real (no solo los tests automatizados, que usan formato `Z`), `./init.sh` exit 0,
  `npm test` 34/34 sin regresión (subió de 22 a 34), grep confirmó que solo
  `src/config/db.js` importa `pg`, sin residuos de test en `reservations`/`labs`,
  checkpoints C1-C5 en verde.
- **Recomendaciones no bloqueantes del reviewer, pendientes para una futura iteración:**
  (1) agregar un test `node:test` que ejerza el overlap con el formato naive real de
  `datetime-local` en vez de depender de la verificación manual; (2) opcionalmente hacer
  el manejo de timezone explícito en código (p. ej. normalizar a UTC en el schema o usar
  `TIMESTAMPTZ` en vez de `TIMESTAMP`) para no depender de que la TZ del proceso Node
  coincida con la de la sesión de Postgres.
- Informes: `progress/impl_reservation_business_rules_and_overlap_validation.md`,
  `progress/review_reservation_business_rules_and_overlap_validation.md`.
- Siguiente: feature 8 (`automated_email_notifications_service`) — agregará `nodemailer`
  como dependencia nueva (ya confirmado con el usuario).
