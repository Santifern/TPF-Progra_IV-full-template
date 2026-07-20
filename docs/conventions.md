# Convenciones — LabControl

> Estilo de código. El reviewer lo verifica contra cada archivo tocado.

## Módulos

- **ESM puro.** `import`/`export` en todo el proyecto (`"type": "module"` en
  `package.json`). Nunca `require`/`module.exports`.
- Extensión explícita en imports relativos: `import x from './x.js'` (Node
  ESM lo exige).

## Backend

- Un archivo = una responsabilidad: un controller por recurso, un service por
  concepto de negocio, un model por tabla/entidad.
- Async/await en todo; nunca `.then()` encadenado.
- Errores: lanzar/`throw` en services y models; los controllers hacen
  `catch (err) { next(err) }`; `errorHandler.js` es el único que arma la
  respuesta de error HTTP.
- Nombres de archivo: `kebab-case.tipo.js` (`reservation.controller.js`,
  `overlap.service.js`, `lab.model.js`).
- Cero dependencias npm nuevas sin reportarlo antes al líder.
- Cero `console.log` de debug al cerrar una feature (usar el logger si existe
  uno, o quitarlo).

## Frontend (`public/`)

- HTML5 + Bootstrap 5 (clases utilitarias, sin CSS custom salvo en
  `shared/css/styles.css`) + JS vanilla + FullCalendar.js donde aplique.
- Un archivo JS por página/vista (`calendar.js`, `requests.js`,
  `admin.js`, `dashboard.js`), cargado con `<script type="module" src="...">`
  cuando use imports, o `<script defer src="...">` si es standalone.
- Todo elemento interactivo relevante para tests lleva `data-testid="..."`.
- El JS de `public/` habla con el backend solo por `fetch()` a rutas de
  `src/routes`; nunca importa nada de `src/`.
- Sin jQuery, sin frameworks (React/Vue/Angular/etc.), sin bundler.

## Tests

- `node:test` + `node:assert/strict`. Nada de Jest/Vitest/Mocha.
- Un test co-ubicado junto a cada archivo que lo amerite:
  `overlap.service.js` -> `overlap.service.test.js`, en la misma carpeta.
- Cada criterio de `acceptance` de la feature en curso debe tener un test que
  lo ejerza explícitamente.
- Tests de modelos contra una base de test real (no mocks de `pg`) cuando sea
  práctico; si se mockea, documentar por qué en el archivo de test.
