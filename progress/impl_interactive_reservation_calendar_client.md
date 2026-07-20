# Informe — Feature 6: interactive_reservation_calendar_client

## Estado

Implementación completa de los 3 criterios de `acceptance`. Pendiente de
revisión del `reviewer` antes de marcar `done`.

## Archivos creados

- `src/models/reservation.model.js` — único archivo (junto a `src/config/db.js`)
  que habla con `pg` para la entidad `reservations`. Crea la tabla de forma
  lazy/idempotente (`CREATE TABLE IF NOT EXISTS`, memoizada en
  `ensureReservationsTable`, mismo patrón que `lab.model.js`) con columnas
  `id SERIAL PRIMARY KEY`, `lab_id INTEGER REFERENCES labs(id)`,
  `requester_email TEXT NOT NULL`, `start_time TIMESTAMP NOT NULL`,
  `end_time TIMESTAMP NOT NULL`, `status TEXT NOT NULL DEFAULT 'confirmed'`.
  Expone `findAll()` (usado por esta feature) y `create()` (dejado listo para
  que la feature 7 lo use, pero **no** se expone por ninguna ruta en esta
  feature).
- `src/services/reservation.service.js` — `listReservations()`, delega en el
  model. Cero SQL, cero conocimiento de Express.
- `src/controllers/reservation.controller.js` — `list(req, res, next)`, arma
  la respuesta 200 con el array de reservas.
- `src/routes/reservations.routes.js` — `GET /` (montado como
  `/api/reservations` en `src/app.js`).
- `src/routes/reservations.routes.test.js` — tests `node:test` contra
  Postgres real (mismo patrón que `labs.routes.test.js`): verifica que
  `GET /api/reservations` devuelve 200 con un array, e inserta una fila con
  prefijo `__test_reservation__` (INSERT directo a la tabla, ya que el POST
  no es parte de esta feature) confirmando que aparece en el listado.
  Limpieza en `finally` por `requester_email LIKE '__test_reservation__%'`.
- `public/client/js/calendar.js` (archivo nuevo, JS vanilla, `type="module"`
  por los `export` al final igual que `admin.js`):
  - `initCalendar()`: inicializa `FullCalendar.Calendar` sobre
    `[data-testid="calendar-container"]` de `index.html`, con
    `initialView: 'timeGridWeek'` (vista semanal/agenda) y `selectable: true`.
  - `events: fetchReservationEvents` — función que FullCalendar invoca
    automáticamente al renderizar/navegar; hace `fetch('/api/reservations')`
    y mapea cada fila a un evento (`id`, `title` con `Lab <lab_id> —
    <requester_email>` o solo el email si `lab_id` es null, `start`, `end`)
    vía `reservationToEvent()`.
  - `dateClick` / `select`: al hacer click (o seleccionar un rango) en un
    slot vacío, llama a `openReservationModal()`, que prellena los inputs
    `reservation-start` / `reservation-end` del modal (formateados a
    `datetime-local` con `toDatetimeLocalValue()`) y lo abre con
    `bootstrap.Modal.getOrCreateInstance(...).show()`.
  - Funciones exportadas (`reservationToEvent`, `fetchReservationEvents`,
    `toDatetimeLocalValue`, `initCalendar`) para que puedan importarse en
    tests futuros si se agrega jsdom; en esta feature no hay test
    automatizado sobre este archivo (ver sección "Verificación manual").

## Archivos modificados

- `src/app.js` — importa y monta `reservationsRoutes` en `/api/reservations`,
  mismo patrón que `apiRoutes`/`authRoutes`/`labsRoutes`.
- `public/client/index.html` (ya existía desde la feature 2 con el
  `data-testid="calendar-container"` vacío):
  - Se agregó el CSS de FullCalendar vía CDN (`fullcalendar@6.1.15`) junto al
    de Bootstrap 5 ya presente, siguiendo la convención de CDN de
    `login.html`/`admin.html`.
  - Se agregó el modal Bootstrap `#reservation-modal`
    (`data-testid="reservation-modal"`) con un form
    (`data-testid="reservation-form"`) con inputs para laboratorio (id
    numérico), inicio, fin y email del solicitante
    (`reservation-lab-input`, `reservation-start-input`,
    `reservation-end-input`, `reservation-email-input`), un `<p>` de error
    (`reservation-form-error`) y un botón submit
    (`reservation-form-submit`) — todo con `data-testid` para tests futuros.
  - Se agregaron los `<script>` de CDN de Bootstrap JS bundle (necesario para
    `bootstrap.Modal`) y FullCalendar JS, y el `<script type="module"
    src="/client/js/calendar.js">` al final del `<body>`.

## Decisión de scope explícita: qué queda para la feature 7

- **NO** se implementó el POST de reservas por ruta (no hay
  `router.post('/', ...)` en `reservations.routes.js`, ni un
  `reservation.controller.create` real conectado). El model tiene un
  `create()` ya escrito y listo para reutilizar, pero deliberadamente no se
  expone ni se llama desde ningún controller/route en esta feature.
- **NO** se implementó `overlap.service.js` ni ninguna validación de
  solapamiento de horarios, capacidad, ni restricción de fines de semana.
- El formulario del modal (`#reservation-form`) captura los datos (lab id,
  fecha/hora de inicio y fin ya prellenadas del click/selección, email) pero
  **su submit NO está conectado a ningún fetch/POST** — no hay listener de
  `submit` en `calendar.js`. Esto es intencional: conectar el submit real a
  `POST /api/reservations` con manejo de conflicto 409 es trabajo de la
  feature 7 (`reservation_business_rules_and_overlap_validation`), que
  también deberá agregar el listener en `calendar.js` (o un archivo nuevo) y
  refrescar el calendario tras un alta exitosa.

## Tests

`src/routes/reservations.routes.test.js`:
- `GET /api/reservations contra Postgres real`
  - `devuelve un array (vacío o no) con status 200` — cubre acceptance #2
    (endpoint disponible y responde JSON).
  - `incluye una reserva insertada directamente en la tabla` — inserta una
    fila de test (`__test_reservation__...`) directamente vía `pool.query`
    (no hay POST expuesto en esta feature) y confirma que el listado la
    incluye. Limpieza en `finally`.

Acceptance #1 (inicialización de FullCalendar en vista semanal) y #3
(apertura de modal Bootstrap al click en slot vacío) no tienen test
`node:test` automatizado, ya que requerirían un DOM real (jsdom, no
disponible como dependencia permitida). Ver verificación manual abajo.

## Verificación manual (acceptance #1 y #3)

- Revisión de código: `public/client/js/calendar.js` construye
  `new window.FullCalendar.Calendar(container, { initialView: 'timeGridWeek',
  selectable: true, events: fetchReservationEvents, dateClick, select })`
  sobre el contenedor `[data-testid="calendar-container"]`, y
  `public/client/index.html` carga `fullcalendar@6.1.15` (CSS y JS) vía CDN
  antes del script del calendario.
- Se levantó el servidor localmente (`node -e "import('./src/app.js')..."`)
  y se hizo `fetch` real a:
  - `GET /client/index.html` → 200, contiene
    `data-testid="calendar-container"`, `data-testid="reservation-modal"` y
    la referencia a `fullcalendar` en el CDN.
  - `GET /api/reservations` → 200, `[]` (sin datos de test en ese momento).
  - `GET /client/js/calendar.js` → 200 (se sirve correctamente como estático).
- Inspección de código confirma que `events: fetchReservationEvents` hace
  `fetch('/api/reservations')` automáticamente (FullCalendar invoca esa
  función al montar/renderizar la vista, sin intervención manual), cubriendo
  acceptance #2 también desde el lado del cliente.
- El modal Bootstrap (`#reservation-modal`) existe en el DOM servido, con
  `data-bs-*` estándar de Bootstrap 5 y `data-testid` en todos los campos;
  `openReservationModal()` usa `bootstrap.Modal.getOrCreateInstance(...).show()`,
  disparado desde los callbacks `dateClick`/`select` de FullCalendar al hacer
  click/seleccionar un slot vacío.
- No se pudo verificar el click real en un navegador (no hay navegador
  headless / Playwright entre las dependencias permitidas); la verificación
  se limita a inspección de código + red conforme a lo acordado con el
  usuario.

## Cumplimiento de arquitectura

- `routes -> controllers -> services -> models -> pg` respetado: solo
  `src/models/reservation.model.js` (vía `src/config/db.js`) importa `pg`.
  Verificado con grep de `from 'pg'` en `src/`: único resultado es
  `src/config/db.js`.
- `reservation.controller.js` no contiene SQL ni lógica de negocio compleja.
- `reservation.service.js` no importa Express ni conoce `req`/`res`.
- `public/client/js/calendar.js` solo usa `fetch()` hacia `/api/reservations`,
  nunca importa nada de `src/`.
- ESM puro en todo el código nuevo, sin `console.log` de debug, sin `any`
  (proyecto JS, no aplica TS), cero dependencias npm nuevas (FullCalendar y
  Bootstrap JS se traen por `<script>` CDN, no se tocó `package.json`).

## Salida de `./init.sh`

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

## Salida de `npm test` (resumen)

```
tests 22
suites 0
pass 22
fail 0
cancelled 0
skipped 0
todo 0
```

Incluye la nueva suite `GET /api/reservations contra Postgres real` (2 tests)
sumada a los 20 tests preexistentes (labs, auth, environment, validate
middleware, api base). El número total de tests subió de 20 a 22, sin
justificación de baja (no bajó).

## Nota sobre `feature_list.json`

No se modificó el `status` de la feature 6 (sigue en `in_progress`); el
líder la marcará `done` tras la revisión del `reviewer`, conforme al
protocolo.
