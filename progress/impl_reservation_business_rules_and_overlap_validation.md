# Informe — Feature 7: reservation_business_rules_and_overlap_validation

## Archivos tocados / creados

- **Creado** `src/services/overlap.service.js`: expone `hasOverlap({ labId, startTime, endTime })`,
  que delega la consulta de solapamiento a `reservation.model.js#findOverlapping()` y devuelve
  `true`/`false`.
- **Modificado** `src/models/reservation.model.js`: se agregó `findOverlapping({ lab_id,
  start_time, end_time })`, que ejecuta la query SQL de solapamiento
  (`start_time < $endTime AND end_time > $startTime`, filtrando por `lab_id` y
  `status = 'confirmed'`) contra `pg`.
- **Modificado** `src/services/reservation.service.js`: se agregó `createReservation(data)`, que
  delega a `reservationModel.create()` (sin lógica de negocio propia, solo persistencia).
- **Modificado** `src/controllers/reservation.controller.js`: se agregó `create(req, res, next)`,
  que 1) rechaza `start_time` en sábado/domingo con 409, 2) invoca `overlap.service.js` y rechaza
  con 409 si hay solapamiento, 3) si todo pasa, llama a `reservationService.createReservation()` y
  responde 201.
- **Creado** `src/schemas/reservation.schema.js`: schema Zod (`lab_id` entero positivo,
  `requester_email` string con formato email, `start_time`/`end_time` coercionados a `Date` con
  `z.coerce.date()`), reutilizado con `validate.middleware.js` (mismo patrón que
  `lab.schema.js`).
- **Modificado** `src/routes/reservations.routes.js`: se agregó `POST /` con
  `validate(reservationSchema)` + `reservationController.create`.
- **Modificado** `public/client/js/calendar.js`: se conectó el submit de `#reservation-form` a
  `fetch('/api/reservations', { method: 'POST', ... })`. En éxito cierra el modal Bootstrap y llama
  a `calendar.refetchEvents()`; en error (400/409) muestra `body.error` en
  `#reservation-form-error` (sin `alert()` nativo).
- **Creado** `src/services/overlap.service.test.js`: tests unitarios de `hasOverlap` (solapamiento
  parcial, total, horario idéntico, sin solapamiento, límite exacto).
- **Modificado** `src/routes/reservations.routes.test.js`: se agregó el bloque
  `POST /api/reservations — reglas de negocio y overlap (feature 7)` con 5 casos.

## Decisión de arquitectura: dónde vive la query de overlap

`docs/architecture.md` es explícito y no ambiguo en este punto: "Ningún archivo fuera de
`src/models/` importa `pg`" es una regla dura, y la sección de `src/services/*.service.js`
menciona textualmente que `overlap.service.js` "decide si dos reservas se superponen" (lógica de
negocio), delegando el acceso a datos a los models. Por eso:

- La query SQL de solapamiento (`NewStart < ExistingEnd AND NewEnd > ExistingStart`) vive en
  `reservation.model.js#findOverlapping()`, que sí importa `pg` (es un model).
- `overlap.service.js` NO importa `pg`; solo invoca `reservationModel.findOverlapping()` y traduce
  el resultado (`conflicts.length > 0`) a un booleano de negocio.

Esto respeta la dirección de dependencias `routes -> controllers -> services -> models -> pg` sin
excepciones.

## Bug de timezone descubierto y su resolución (fuera del scope de negocio, pero necesario para
que la validación de solapamiento sea correcta)

La tabla `reservations` usa `TIMESTAMP` (sin zona horaria) y la sesión de Postgres corre en
`America/Asuncion` (no UTC). Se detectó que insertar un string ISO crudo con sufijo `Z` (p. ej.
`'2026-08-11T10:00:00.000Z'`) como parámetro de una query produce un corrimiento horario al
guardarse (Postgres interpreta el offset y ajusta el valor `wall-clock` a la zona de la sesión),
mientras que insertar un objeto `Date` de JS se guarda y se relee de forma consistente (round-trip
estable). Como el flujo real de producción siempre pasa objetos `Date` (gracias a
`z.coerce.date()` en `reservation.schema.js`), la ruta de producción es internamente consistente y
NO tiene este bug. Sin embargo, los tests que insertaban filas de "setup" directamente vía
`pool.query` con strings ISO crudos generaban datos con corrimiento horario, lo que rompía la
detección de solapamiento en la comparación con las reservas creadas por el flujo real (`Date`
objects). Se corrigió insertando los datos de setup de test también como objetos `Date`
(`new Date('...')`), documentado en los propios archivos de test. No se tocó el esquema de la
tabla ni ningún otro código de producción: es exclusivamente una corrección en los datos de prueba
para que reflejen el mismo tipo de dato que usa el flujo real.

## Resumen de tests añadidos

- `src/services/overlap.service.test.js` (5 sub-tests): solapamiento parcial, solapamiento total,
  horario idéntico, sin solapamiento, y límite exacto (termina justo cuando empieza la existente —
  no debe solapar).
- `src/routes/reservations.routes.test.js`, nuevo bloque `POST /api/reservations` (5 sub-tests):
  - 400 si falta `requester_email` (validación Zod).
  - 409 si `start_time` cae en sábado (2026-08-15).
  - 409 si el horario se solapa con una reserva `confirmed` ya insertada para el mismo `lab_id`.
  - 201 al crear una reserva válida sin conflictos.
  - La reserva creada aparece luego en `GET /api/reservations`.
  - Limpieza completa en `finally` (reservas y laboratorio de test) con prefijo
    `__test_reservation__`.

## Salida final de `./init.sh`

```
── 6. Tests (node:test) ────────────────────────────────
[OK]
── 7. Resumen ──────────────────────────────────────────
[OK]    Entorno listo. Puedes empezar a trabajar.
```

`npm test` completo: `tests 34`, `pass 34`, `fail 0`.

## Verificación manual del frontend

- Se revisó `public/client/index.html`: el modal `#reservation-modal` con el formulario
  `#reservation-form` (inputs `reservation-lab`, `reservation-start`, `reservation-end`,
  `reservation-email`) ya existía desde la feature 6 (con `data-testid` correspondientes).
- Se conectó el listener `submit` en `calendar.js` (`handleReservationFormSubmit`), que arma el
  payload (`lab_id`, `start_time`, `end_time`, `requester_email`) y hace `fetch(POST
  /api/reservations)`.
- En éxito: cierra el modal Bootstrap (`bootstrap.Modal.getOrCreateInstance(modalEl).hide()`) y
  llama a `calendar.refetchEvents()` para refrescar el calendario sin recargar la página.
- En error (400/409): muestra `body.error` en `#reservation-form-error` (quitando `d-none`), sin
  usar `alert()` nativo.
- No se pudo levantar un navegador real en este entorno de agente (sin GUI); la verificación es
  por lectura de código + los tests de backend que cubren los mismos contratos de la API que
  consume el frontend (400/409/201 con los mismos payloads que arma `handleReservationFormSubmit`).
  Se recomienda una verificación manual visual adicional en un navegador si el líder lo requiere.

## Cumplimiento de arquitectura

- `overlap.service.js` no importa `pg` ni Express; solo invoca al model.
- `reservation.controller.js` no contiene SQL; delega a services.
- `reservation.model.js` es el único archivo (junto a `db.js`) que ejecuta SQL para esta entidad.
- `reservations.routes.js` solo define el endpoint y encadena middleware + controller.
- `calendar.js` solo usa `fetch()`, nunca importa nada de `src/`.
- Cero dependencias npm nuevas.
- Cero `console.log` de debug en el código final.

## Estado

Implementación completa, `./init.sh` en verde, 34/34 tests pasando. Pendiente de revisión del
`reviewer` antes de marcar la feature como `done` en `feature_list.json`.
