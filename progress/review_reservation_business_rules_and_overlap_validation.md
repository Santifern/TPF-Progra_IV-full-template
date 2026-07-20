# Review — feature 7 (reservation_business_rules_and_overlap_validation)

**Veredicto:** APPROVED

## Contexto de scope acordado

- La query SQL de overlap (start_time < $endTime AND end_time > $startTime) vive en
  src/models/reservation.model.js#findOverlapping(), no en el service, porque
  docs/architecture.md prohibe que ningun archivo fuera de src/models/ importe pg.
  src/services/overlap.service.js solo invoca al model. Acordado de antemano, no se penaliza.
- Feature 6 ya dejo reservation.model.js#create(), el modal Bootstrap y el calendario
  funcionando; esta feature conecta el submit real y agrega el POST con validacion de negocio.

## Verificacion de arquitectura y capas

- grep de from pg en todo src/: unico resultado src/config/db.js (igual que en
  features 5 y 6, ya aceptado desde la feature 3). overlap.service.js no importa pg ni
  Express; solo import * as reservationModel from ../models/reservation.model.js. Cumple
  docs/architecture.md lineas 17-19, 29.
- reservation.model.js#findOverlapping() (lineas 73-85) ejecuta la unica query SQL de
  solapamiento, filtrando lab_id y status igual a confirmed, con la formula matematica
  Existing.start_time menor que NewEnd AND Existing.end_time mayor que NewStart (equivalente
  por simetria a NewStart menor que ExistingEnd AND NewEnd mayor que ExistingStart, que pide el
  criterio 2 de la feature). Cumple docs/architecture.md lineas 20-22.
- reservation.controller.js#create (lineas 36-68): sin SQL, sin logica de negocio no trivial
  mas alla de orquestar servicios (chequeo de fin de semana con Date.getDay(), delega el
  overlap a overlap.service.js, delega la persistencia a reservation.service.js). Cumple
  docs/architecture.md lineas 14-16, 27, 54-58 (usa next(err) en el catch).
- reservation.service.js#createReservation delega 1 a 1 a reservationModel.create(), cero
  logica propia. Cumple lineas 17-19, 31.
- reservations.routes.js: router.post con validate(reservationSchema) y
  reservationController.create, cero SQL, cero logica. Cumple lineas 12-13.
- calendar.js: el nuevo handleReservationFormSubmit solo usa fetch(), no importa nada de
  src/. Cumple docs/conventions.md lineas 34-35.
- Convenciones: ESM puro, async/await sin then encadenado, nombres kebab-case.tipo.js, cero
  dependencias npm nuevas (confirmado en package.json: express, jsonwebtoken, pg, zod, sin
  cambios), cero console.log de debug (grep console.log en src/ sin resultados).

## Punto de atencion especial - timezone (verificado a fondo, no solo el informe)

Verifique el flujo real end-to-end, no solo el argumento del informe:

1. Formato real que manda calendar.js: toDatetimeLocalValue() (lineas 61-66) formatea a
   YYYY-MM-DDTHH:mm (formato nativo de un input datetime-local), y
   handleReservationFormSubmit (lineas 123-128) manda ese string crudo tal cual en el JSON
   body, sin sufijo Z, sin offset de ningun tipo (naive datetime string). Esto es distinto
   de lo que el informe discute (strings con sufijo Z) y distinto de lo que usan los tests HTTP
   nuevos en reservations.routes.test.js (todos usan ISO completo con Z, ej.
   2026-08-11T11:00:00.000Z). Es una discrepancia real entre el formato que testean los tests
   y el formato que realmente manda el frontend.
2. Coercion: reservation.schema.js usa z.coerce.date(), equivalente a new Date(string).
   Segun ECMA-262, un string de fecha-hora ISO sin offset se interpreta como hora local del
   proceso Node (no UTC), a diferencia de un string con Z (que si es UTC explicito). Esto
   confirma que el analisis del implementer sobre el bug no cubre el caso real de produccion
   (formato naive), solo el caso de setup de tests (formato Z).
3. Prueba de extremo a extremo real, hecha por mi: levante la app real (src/app.js) y envie
   dos POST HTTP reales (usando node:http, sin mocks) con el mismo formato exacto que manda
   calendar.js (start_time igual a 2026-08-11T10:00, sin Z), para dos reservas que se solapan
   en el mismo lab_id: POST 1 (10:00-12:00) devolvio 201 (reserva creada); POST 2 (11:00-13:00,
   se solapa) devolvio 409 con un error indicando que el laboratorio ya esta ocupado en el
   horario solicitado. El overlap se detecto correctamente con el formato real de produccion,
   no solo con el formato Z que usan los tests automatizados.
4. Por que funciona pese a la discrepancia de formato: confirme que el proceso Node corre con
   zona horaria America/Asuncion (Intl.DateTimeFormat resolvedOptions timeZone) y que la
   sesion de Postgres tambien reporta America/Asuncion (SHOW TIMEZONE). Como ambas coinciden,
   la interpretacion hora local de new Date sobre un string sin Z y el guardado de ese mismo
   objeto Date contra una columna TIMESTAMP sin tz son consistentes entre si de forma
   deterministica: toda comparacion de solapamiento sigue siendo valida porque la funcion
   Date a valor almacenado es la misma para la reserva nueva y para cualquier reserva
   previamente insertada por el mismo proceso, sea cual sea el formato de string de entrada
   (con Z o naive). Esto no es una garantia de que el dato absoluto en UTC sea correcto (es un
   acoplamiento implicito entre TZ del proceso Node y TZ de la sesion PG, no reforzado por
   codigo), pero para el criterio de aceptacion de esta feature (que el 409 se dispare
   correctamente al solaparse dos reservas) el comportamiento es correcto en este entorno,
   verificado independientemente por mi con el formato real del frontend.
5. Sobre los tests nuevos: en reservations.routes.test.js, la reserva existente de setup
   se inserta via pool.query directo con objetos Date de Node (usando new Date con un string
   con sufijo Z), no via un POST HTTP real, pero la reserva nueva en el subtest de overlap si
   llega por un POST HTTP real (node:http), aunque con formato Z (no naive). Ambos caminos
   (setup directo con objeto Date, y HTTP real con coercion Zod) terminan produciendo un
   objeto Date de Node antes de tocar pg, asi que no hay bypass real de la ruta de
   serializacion de pg entre ambos: el riesgo senalado en el encargo (que el test ocultara el
   bug insertando el setup directo) no se concreta en este caso, porque la comparacion
   relevante (objeto Date vs objeto Date) es la misma que ocurre en produccion real. La unica
   brecha real de cobertura es que ningun test automatizado ejercita el formato naive
   (datetime-local, sin Z) que calendar.js realmente manda; lo cubri yo con una prueba manual
   de extremo a extremo (ver punto 3), pero recomiendo que una futura iteracion agregue un
   test node:test con ese formato exacto para no depender de verificacion manual en este
   punto. No lo considero bloqueante: los criterios de aceptacion literales de la feature 7
   (control de overlap y 409 estructurado) estan cumplidos y verificados de forma
   independiente con el formato real.

Conclusion sobre el timezone: no hay bug bloqueante. La explicacion del informe es
parcialmente imprecisa (el arreglo real no es que el flujo de produccion siempre use objetos
Date, sino que la TZ del proceso Node coincide con la TZ de la sesion de Postgres, lo cual
hace deterministica y consistente la comparacion de solapamiento sea cual sea el formato de
string de entrada), pero el comportamiento observable (409 en el overlap real) es correcto,
verificado por mi de forma independiente con el formato real del frontend, no solo con el
formato de los tests.

## Ejecucion independiente

- ./init.sh: exit code 0 (Postgres conecta, node --check sin errores de sintaxis, seccion de
  tests en verde).
- npm test corrido de forma aislada: tests 34, pass 34, fail 0, cancelled 0,
  skipped 0, coincide con lo reportado por el implementer (34/34), sube de 22 (feature 6) a 34.
- Verificacion de residuos de test tras npm test: conteo de reservations con
  requester_email like test_reservation dio 0; test_overlap dio 0. Sin filas basura.
- Prueba manual propia (overlap con formato naive real) limpiada correctamente
  (conteo de test_tzcheck dio 0 filas tras limpieza).

## Criterios de aceptacion (feature 7)

1. reservation.controller.js intercepta el POST de reservas y ejecuta overlap.service.js:
   cumplido, create() (linea 46) llama a overlapService.hasOverlap() antes de persistir.
   Cubierto por el subtest que rechaza con 409 si el horario se solapa, y verificado
   independientemente con mi prueba manual de formato real.
2. El overlap service ejecuta la query matematica de solapamiento en la DB para bloquear
   horarios identicos: cumplido, findOverlapping() en el model ejecuta esa formula
   (equivalente por simetria) contra Postgres. Cubierto por 5 subtests en
   overlap.service.test.js (parcial, total, identico, sin solapamiento, limite exacto).
3. El servidor devuelve un JSON de error estructurado con HTTP 409 si el laboratorio ya esta
   ocupado o si la fecha cae en fin de semana: cumplido, ambos casos devuelven un objeto con
   campo error y status 409 (lineas 41-44 y 52-56 de reservation.controller.js). Cubierto por
   los subtests que rechazan con 409 por fin de semana y por solapamiento.

## Checkpoints

- C1: [x] Arnes completo (AGENTS.md, init.sh, feature_list.json, progress/current.md, los
      3 docs incluido docs/verification.md); init.sh exit 0.
- C2: [x] Una sola feature en in_progress (id 7) en feature_list.json.
- C3: [x] Direccion de dependencias respetada (routes a controllers a services a models a pg);
      unico archivo que importa pg en todo src/ es src/config/db.js; ningun controller tiene SQL
      ni logica de negocio no trivial; ningun service importa Express; calendar.js no importa
      nada de src/, solo fetch(); cero dependencias npm nuevas; sin console.log de debug.
- C4: [x] node --check sin errores de sintaxis; npm test con 34 tests, todos verdes; cada
      criterio de aceptacion de la feature 7 tiene test explicito (overlap, fin de semana, 201
      valido) mas mi verificacion manual independiente del formato real (datetime-local);
      numero de tests subio de 22 a 34, justificado en el informe y coherente con lo observado.
- C5: [x] Sin archivos basura detectados; tablas reservations y labs verificadas sin residuos
      de test tras npm test (conteo en 0); informe de implementacion presente en
      progress/impl_reservation_business_rules_and_overlap_validation.md; feature aun en
      in_progress en feature_list.json a la espera de que el lider la cierre (correcto, el
      implementer no la marco done); pendiente que el lider agregue la entrada correspondiente
      en progress/history.md al cerrar la sesion (mismo patron que features anteriores).

## Cambios requeridos (no bloqueantes, recomendacion para el lider)

1. (No bloqueante) Agregar un test node:test que ejerza el overlap usando el formato exacto que
   manda calendar.js (datetime-local naive, sin Z, ej. 2026-08-11T10:00) en lugar de solo el
   formato ISO con Z, para no depender de verificacion manual en este punto en el futuro.
2. (No bloqueante) Corregir la explicacion del bug de timezone en el informe del implementer y
   en los comentarios de codigo relacionados: la razon real de que no haya corrimiento es que
   la TZ del proceso Node coincide con la TZ de la sesion de Postgres (America/Asuncion en
   ambos), no que el flujo de produccion siempre use objetos Date (el frontend real manda un
   string naive sin offset, que se interpreta como hora local del proceso, no UTC).
