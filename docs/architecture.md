# Arquitectura — LabControl

> Capas y dirección de dependencias. El reviewer rechaza cualquier cambio que
> las viole.

## Capas (backend)

```
routes -> controllers -> services -> models -> pg
```

- **`src/routes/*.routes.js`** — Solo define endpoints y qué controller
  atiende cada uno. Cero lógica de negocio, cero SQL.
- **`src/controllers/*.controller.js`** — Parsea `req`, valida con los
  middlewares, llama a uno o más services, arma la `res`. Cero SQL directo,
  cero lógica de negocio compleja (eso vive en services).
- **`src/services/*.service.js`** — Lógica de negocio (p. ej.
  `overlap.service.js` decide si dos reservas se superponen). Puede llamar a
  varios models. Cero acceso directo a `pg`.
- **`src/models/*.model.js`** — Únicos archivos que importan `pg` y ejecutan
  SQL. Exponen funciones simples (`findById`, `create`, `listByLab`, etc.),
  sin lógica de negocio.
- **`src/middlewares/`** — `auth.middleware.js` verifica el JWT y setea
  `req.user`; `validate.middleware.js` valida input de request; sin acceso a
  DB.

## Regla dura de capas

- **Ningún archivo fuera de `src/models/` importa `pg`.**
- **Ningún controller contiene SQL ni lógica de negocio no trivial.**
- **Ningún service importa Express (`req`/`res`) ni conoce HTTP.**

## Frontend (`public/`)

- `public/client/` — vista pública (calendario de reservas, formulario de
  solicitud).
- `public/admin/` — vista de administración (dashboard, gestión de labs).
- `public/shared/` — CSS y JS compartido entre ambas vistas (p. ej.
  `shared/js/auth.js` maneja el JWT guardado en el cliente).
- Todo el frontend es HTML + JS plano + Bootstrap 5 + FullCalendar.js. **Sin
  bundler, sin framework, sin build step.**
- El frontend **nunca** importa módulos de `src/`. Toda comunicación con el
  backend es vía `fetch()` a `src/routes`.
- El servidor Express sirve `public/` como estático desde un subpath único
  (ver `index.js` / `src/app.js`); no hay dos servidores ni dos puertos.

## Autenticación

- JWT. `auth.middleware.js` lee el token de `Authorization: Bearer <token>` o
  de una cookie, lo verifica con `JWT_SECRET`, y setea `req.user`.
- Rutas de administración y escritura de reservas requieren
  `auth.middleware.js`. Lectura pública (ver disponibilidad) no.

## Manejo de errores

- Todo error async se propaga a `errorHandler.js` (middleware de error de
  Express, al final de la cadena). Los controllers no hacen `try/catch` con
  `res.status(500)` repetido; usan `next(err)`.
