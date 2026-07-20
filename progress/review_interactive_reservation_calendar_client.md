# Review — feature 6 (interactive_reservation_calendar_client)

**Veredicto:** APPROVED

## Contexto de scope acordado

- Tabla `reservations` nueva (`id`, `lab_id` FK a `labs.id`, `requester_email`, `start_time`,
  `end_time`, `status` default `'confirmed'`), creada de forma lazy/idempotente desde
  `src/models/reservation.model.js`, mismo patron que `labs` en la feature 5. No se penaliza,
  acordado de antemano.
- Esta feature es solo el listado (`GET /api/reservations`) y la vista de calendario del cliente.
  El POST real de reservas con validacion de overlap es scope explicito de la feature 7
  (`reservation_business_rules_and_overlap_validation`), aun `pending`. El modal Bootstrap captura
  datos pero su submit no esta conectado a ningun fetch/POST todavia, intencional y correcto para
  esta feature, no se penaliza.
- FullCalendar.js y Bootstrap JS bundle se traen via CDN (`<script>` tag), no como dependencias
  npm, convencion ya usada en el proyecto para frontend sin bundler.

## Verificacion de archivos (codigo real, no solo el informe)

### src/models/reservation.model.js
- Unico archivo de esta feature (junto a src/config/db.js) que importa pg
  (import pool from '../config/db.js'). ensureReservationsTable() memoiza la promesa del
  CREATE TABLE IF NOT EXISTS, mismo patron que lab.model.js. Expone findAll() (usado por esta
  feature) y create() (dejado listo para la feature 7, no expuesto por ninguna ruta). Cumple
  docs/architecture.md lineas 20-22, 29.

### src/services/reservation.service.js
- listReservations() delega en el model. Cero import de pg, cero conocimiento de Express.
  Cumple docs/architecture.md lineas 17-19, 31.

### src/controllers/reservation.controller.js
- list(req, res, next): try/catch + next(err), arma la respuesta 200 con el array de
  reservas. Cero SQL, cero logica de negocio. Cumple docs/architecture.md lineas 14-16, 27, 54-58.

### src/routes/reservations.routes.js
- Solo router.get('/', reservationController.list). Cero SQL, cero logica de negocio. Confirmado
  con grep que NO existe router.post en el archivo, consistente con la decision de scope
  documentada (el POST es feature 7). Cumple docs/architecture.md lineas 12-13.

### src/app.js
- Monta reservationsRoutes en /api/reservations (linea 5, 15), mismo patron que
  apiRoutes/authRoutes/labsRoutes.

### public/client/index.html
- CDN de FullCalendar (CSS linea 13-16, JS linea 121) junto al de Bootstrap 5 ya presente.
  Contenedor data-testid="calendar-container" (linea 21) reutilizado de la feature 2. Modal
  Bootstrap #reservation-modal (data-testid="reservation-modal", linea 28-35) con form
  data-testid="reservation-form" e inputs con data-testid (reservation-lab-input,
  reservation-start-input, reservation-end-input, reservation-email-input), p de error
  (reservation-form-error) y boton submit (reservation-form-submit). Cumple
  docs/conventions.md linea 33 (data-testid en todo elemento interactivo relevante). Script de
  Bootstrap JS bundle (necesario para bootstrap.Modal) y FullCalendar JS cargados antes del
  script type module src client js calendar.js final.

### public/client/js/calendar.js
- initCalendar() (linea 94-111): instancia new window.FullCalendar.Calendar(container, {
  initialView: 'timeGridWeek', selectable: true, events: fetchReservationEvents, dateClick, select
  }) sobre [data-testid="calendar-container"], vista semanal cumplida.
- fetchReservationEvents (linea 44-51): fetch('/api/reservations'), mapea con
  reservationToEvent; se usa como funcion events de FullCalendar, que la invoca
  automaticamente al renderizar/navegar, fetch automatico cumplido.
- dateClick/select (linea 102-107) llaman a openReservationModal() (linea 73-87), que
  prellena reservation-start/reservation-end y hace
  window.bootstrap.Modal.getOrCreateInstance(modalEl).show(), apertura de modal al hacer click
  en slot vacio cumplida.
- No importa nada de src/, solo fetch(). Cumple docs/conventions.md lineas 34-35.
- Sin listener de submit en el form, confirmado, consistente con la decision de scope
  documentada (feature 7 conectara el POST real).

### src/routes/reservations.routes.test.js
- Contra Postgres real (app.listen(0), sin mocks de pg), 2 subtests: GET /api/reservations
  devuelve array con status 200 (cubre acceptance 2 desde el lado del servidor), e inserta una
  fila con prefijo __test_reservation__ directamente via pool.query (ya que no hay POST
  expuesto en esta feature) y confirma que el listado la incluye. Limpieza en finally con
  DELETE FROM reservations WHERE requester_email LIKE __test_reservation__%.

## Ejecucion independiente

- ./init.sh ejecutado por el reviewer: exit code 0, incluida conexion real a Postgres,
  chequeo de sintaxis y tests en verde.
- npm test ejecutado de forma aislada: 22 tests, 22 pass, 0 fail, 0 cancelled, 0 skipped,
  incluye la nueva suite "GET /api/reservations contra Postgres real" (2 subtests) sumada a los 20
  tests preexistentes. Sube de 20 a 22, consistente con lo reportado.
- grep de imports de pg en todo src/: unico resultado src/config/db.js. Ningun
  controller, service, route de reservations importa pg directamente.
- grep de router.post en src/routes/reservations.routes.js: sin resultados, confirmado que no
  hay POST implementado en esta feature.
- Busqueda de overlap.service.js en todo el repo: no existe ningun archivo con ese nombre,
  confirmado que la logica de overlap no se implemento (por diseno, scope de la feature 7).
- Verificacion independiente de limpieza de datos: se corrio SELECT COUNT(*) FROM reservations
  WHERE requester_email LIKE __test_reservation__% contra la DB real despues de npm test,
  resultado 0. Tambien se verifico labs (__test_lab__%), resultado 0. Ningun residuo de test
  queda en la base.

## Criterios de aceptacion (feature 6)

1. public/client/js/calendar.js inicializa FullCalendar.js dentro de index.html, configurando
   la vista de agenda semanal: cumplido, verificado en codigo (initialView timeGridWeek
   sobre calendar-container).
2. El calendario realiza un fetch automatico a GET /api/reservations para pintar los slots
   ocupados en formato JSON: cumplido, verificado en codigo (events fetchReservationEvents
   invocado automaticamente por FullCalendar) y en los 2 subtests de reservations.routes.test.js
   que ejercen el endpoint contra Postgres real.
3. Al hacer click en un slot vacio se abre un modal Bootstrap responsive para capturar los datos
   de la solicitud de reserva: cumplido, verificado en codigo (dateClick/select llaman a
   openReservationModal que hace bootstrap.Modal.getOrCreateInstance show) y en el DOM
   servido (GET /client/index.html contiene el modal con data-testid en todos los campos). Sin
   test node:test automatizado por ausencia de DOM real (jsdom no esta entre las dependencias
   permitidas), documentado explicitamente en el informe como verificacion manual, consistente con
   el precedente de la feature 5 (criterio 3, admin.js) ya aprobado con el mismo criterio.

## Checkpoints

- C1: [x] Arnes completo (AGENTS.md, init.sh, feature_list.json, progress/current.md, los
      3 docs incluyendo docs/verification.md); init.sh exit 0.
- C2: [x] Una sola feature en in_progress (id 6) en feature_list.json.
- C3: [x] Direccion de dependencias respetada (routes controllers services models pg);
      unico archivo que importa pg en todo src/ es src/config/db.js; ningun controller tiene
      SQL ni logica de negocio no trivial; ningun service importa Express; calendar.js no importa
      nada de src/, solo fetch(); cero dependencias npm nuevas (FullCalendar y Bootstrap JS por
      CDN, no se toco package.json); sin console.log de debug detectado.
- C4: [x] node --check sin errores de sintaxis (verificado via init.sh seccion 5); npm test
      con 22 tests, todos verdes; cada criterio de acceptance de la feature 6 tiene test
      (criterio 2) o verificacion manual documentada (criterios 1 y 3, justificado por ausencia de
      DOM real sin agregar dependencias no acordadas, mismo criterio aplicado en la feature 5); el
      numero de tests subio de 20 a 22, justificado en
      progress/impl_interactive_reservation_calendar_client.md.
- C5: [x] Sin archivos basura detectados; tablas reservations y labs verificadas sin residuos
      de test tras npm test (COUNT igual a 0 en ambas); informe de implementacion presente en
      progress/impl_interactive_reservation_calendar_client.md; feature aun en in_progress en
      feature_list.json a la espera de que el lider la cierre (correcto, el implementer no la
      marco done).

## Cambios requeridos

Ninguno.
