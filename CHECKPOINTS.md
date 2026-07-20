# CHECKPOINTS — Evaluación del estado final

> En sistemas multi-agente no se evalúa el camino, se evalúa el destino.
> Estos son los checkpoints objetivos que un revisor (humano o IA) usa para
> decidir si el proyecto está sano. El reviewer marca `[x]`/`[ ]` y rechaza el
> cierre si queda algún box vacío.

## C1 — El arnés está completo

- [ ] Existen los archivos base: `AGENTS.md`, `init.sh`, `feature_list.json`,
      `progress/current.md`.
- [ ] Existen los 3 docs: `docs/architecture.md`, `docs/conventions.md`,
      `docs/verification.md`.
- [ ] `./init.sh` termina con exit code 0.

## C2 — El estado es coherente

- [ ] Como mucho una feature en `in_progress` en `feature_list.json`.
- [ ] Toda feature `done` tiene tests asociados que pasan.
- [ ] `progress/current.md` está vacío o describe solo la sesión activa.

## C3 — El código respeta la arquitectura

- [ ] La dirección de dependencias se respeta (routes ← controllers ←
      services ← models ← pg); ningún archivo fuera de `src/models/` importa
      `pg` ni ejecuta SQL.
- [ ] Ningún controller contiene lógica de negocio no trivial (vive en
      services).
- [ ] Ningún service importa Express (`req`/`res`).
- [ ] El JS de `public/` nunca importa módulos de `src/`; solo usa `fetch()`.
- [ ] Cero dependencias npm nuevas respecto al `package.json` acordado.
- [ ] No hay `console.log` de debug ni TODOs sin contexto.

## C4 — La verificación es real

- [ ] `node --check` pasa sin errores de sintaxis en todo `src/` e `index.js`.
- [ ] `npm test` (`node --test`) muestra > 0 tests y todos verdes.
- [ ] Cada criterio de `acceptance` de la feature trabajada tiene su test (o,
      si es frontend sin lógica extraíble, una verificación manual descrita
      en el informe).
- [ ] El número total de tests no bajó sin justificación en `progress/`.

## C5 — La sesión se cerró bien

- [ ] No hay archivos basura sin trackear (`*.tmp`, builds fuera de `.gitignore`).
- [ ] `progress/history.md` tiene una entrada por la última sesión.
- [ ] La feature trabajada está reflejada en su estado correcto en `feature_list.json`.
