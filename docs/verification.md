# Verificación — LabControl

> Comandos canónicos. Si no está aquí, no cuenta como "verificado".

## Requisitos previos

- Node >= 20.
- Postgres corriendo y accesible con las credenciales de `.env`
  (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`).
- `npm install` ejecutado (`node_modules/` presente).

## Comandos

| Qué hace | Comando |
|---|---|
| Instalar dependencias | `npm install` |
| Levantar el servidor | `npm start` (o `npm run dev` con auto-reload) |
| Correr todos los tests | `npm test` (equivale a `node --test src/**/*.test.js`) |
| Chequeo de sintaxis de un archivo | `node --check <archivo>.js` |
| Verificación completa de sesión | `./init.sh` |

## Cómo demostrar que una feature funciona

1. **Lógica pura (services/models):** test en `node:test` que cubra cada
   bullet de `acceptance`. Correr `npm test` y pegar el resultado en el
   informe (`progress/impl_<feature>.md`).
2. **Endpoints (controllers/routes):** levantar el servidor (`npm start`) y
   golpear el endpoint con `curl` o similar, mostrando request y response.
   Ejemplo:
   ```
   curl -X POST http://localhost:3000/api/reservations \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <token>" \
     -d '{"labId":1,"start":"2026-08-01T10:00:00Z","end":"2026-08-01T11:00:00Z"}'
   ```
3. **Frontend (`public/`):** no hay test runner de DOM en este proyecto.
   Verificación manual: levantar el servidor, abrir la vista en el navegador,
   describir en el informe los pasos seguidos y el resultado observado
   (capturas si es posible). Si la lógica de la vista es no trivial,
   extraerla a una función pura y testearla con `node:test`.

## `init.sh`

Corre, en orden (barato -> caro):

1. Entorno: versión de Node, `npm` disponible, `node_modules` presente.
2. Conectividad a Postgres con las variables de `.env`.
3. Archivos base del arnés presentes.
4. `feature_list.json` válido (JSON + reglas de estado).
5. `node --check` sobre todos los `.js` de `src/` (sintaxis).
6. `npm test`.

Si cualquier paso falla, el script termina con exit code distinto de 0 y no
se debe declarar ninguna feature como `done`.
