# Informe — static_frontend_skeleton_layout (feature id=2)

## Archivos creados

- `public/login.html` — HTML5 básico (doctype, html, head, body) + CDN Bootstrap 5 CSS (`https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css`) en `<head>`.
- `public/client/index.html` — HTML5 básico + contenedor `<div data-testid="calendar-container"></div>` vacío, listo para inicializar FullCalendar.
- `public/admin/admin.html` — HTML5 básico + `<script type="module" src="/admin/js/admin.js"></script>` al final de `<body>`.
- `public/admin/js/admin.js` — placeholder ESM con solo comentarios, sin lógica.

No se tocó ningún otro archivo. No se crearon `public/admin/js/dashboard.js`, `public/client/js/*` ni `public/shared/*` (fuera de scope de esta feature).

## Verificación manual (curl), según docs/verification.md

Servidor levantado con `node index.js` (usa `.env` ya presente, `PORT=3000`):

```
$ curl -s -o /dev/null -w "login.html: %{http_code}\n" http://localhost:3000/login.html
login.html: 200

$ curl -s -o /dev/null -w "client/index.html: %{http_code}\n" http://localhost:3000/client/index.html
client/index.html: 200

$ curl -s -o /dev/null -w "admin/admin.html: %{http_code}\n" http://localhost:3000/admin/admin.html
admin/admin.html: 200
```

Los tres endpoints devuelven 200, servidos como estáticos por `express.static('public')` en `src/app.js` (sin cambios en backend). Servidor detenido tras la verificación.

## `node --test` (sin regresión)

```
> labcontrol@0.1.0 test
> node --test src/**/*.test.js

✔ GET /api responde 200 con { status: "ok" } (34.4126ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 444.8171
```

Se mantiene el único test existente (feature 1) en verde. No se agregaron tests `node:test` para esta feature porque son archivos HTML/JS estáticos sin lógica extraíble, según indica explícitamente el criterio de `acceptance` (verificación manual).

## `./init.sh`

Resultado por secciones:

- Entorno: OK (node v24.15.0, npm 11.12.1, node_modules presente, `.env` presente).
- Conectividad a Postgres: FAIL (`SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`) — esperado y fuera de scope, corresponde a la feature 3 (`database_infrastructure_connection`), aún `pending`.
- Archivos base del arnés: OK.
- `feature_list.json` válido: OK (3 features).
- `node --check` sobre `src/`: OK, sin errores de sintaxis.
- `npm test`: OK, 1 test pasando, 0 fallos.
- Resumen general: FAIL únicamente por la sección de Postgres (no responsabilidad de esta feature).

## Estado

Feature `static_frontend_skeleton_layout` (id=2) implementada según `acceptance`. Pendiente de revisión por el `reviewer` antes de marcar `done`.
