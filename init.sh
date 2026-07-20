#!/usr/bin/env bash
# init.sh — Verificación e inicialización del entorno (LabControl / Node+Express+PG)
#
# Lo ejecuta el agente al COMENZAR una sesión y antes de declarar cualquier
# feature como `done`. Si falla, la sesión no debe avanzar.
#
# Orden: lo barato primero (entorno, archivos, JSON), DB después, tests al
# final, para fallar rápido sin gastar tiempo en pasos costosos.

set -u
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[0;33m'; NC='\033[0m'
ok()   { printf "${GREEN}[OK]${NC}    %s\n" "$1"; }
warn() { printf "${YELLOW}[WARN]${NC}  %s\n" "$1"; }
fail() { printf "${RED}[FAIL]${NC}  %s\n" "$1"; }

EXIT_CODE=0
cd "$(dirname "$0")" || exit 1

echo "── 1. Verificando entorno ─────────────────────────────"

if ! command -v node >/dev/null 2>&1; then fail "node no está instalado"; exit 1; fi
ok "node -> $(node --version)"

if ! command -v npm >/dev/null 2>&1; then fail "npm no está instalado"; exit 1; fi
ok "npm -> $(npm --version)"

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
  fail "Se requiere Node >= 20 (tienes $(node --version))"; EXIT_CODE=1
else
  ok "Versión de Node compatible"
fi

if [ ! -d "node_modules" ]; then
  fail "Falta node_modules. Ejecuta 'npm install' antes de continuar."; EXIT_CODE=1
else
  ok "node_modules presente"
fi

if [ ! -f ".env" ]; then
  warn "Falta .env (copia .env.example y completa credenciales reales)"
else
  ok "Existe .env"
fi

echo ""
echo "── 2. Verificando conexión a Postgres ──────────────────"

if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

node --input-type=module - <<'JS' 2>/tmp/labcontrol_pg.log
import pg from 'pg';

const client = new pg.Client({
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  connectionTimeoutMillis: 3000,
});

try {
  await client.connect();
  await client.query('SELECT 1');
  console.log('[OK]    Conexión a Postgres exitosa');
  await client.end();
  process.exit(0);
} catch (err) {
  console.log(`[FAIL]  No se pudo conectar a Postgres: ${err.message}`);
  process.exit(1);
}
JS
if [ $? -ne 0 ]; then
  fail "Postgres no accesible — revisa /tmp/labcontrol_pg.log y las variables PG* en .env"
  tail -5 /tmp/labcontrol_pg.log 2>/dev/null
  EXIT_CODE=1
fi

echo ""
echo "── 3. Verificando archivos base del arnés ──────────────"

for f in AGENTS.md feature_list.json progress/current.md \
         docs/architecture.md docs/conventions.md docs/verification.md CHECKPOINTS.md; do
  if [ ! -f "$f" ]; then fail "Falta archivo base: $f"; EXIT_CODE=1; else ok "Existe $f"; fi
done

echo ""
echo "── 4. Validando feature_list.json ──────────────────────"

node - <<'JS'
const fs = require('fs');
try {
  const data = JSON.parse(fs.readFileSync('feature_list.json', 'utf8'));
  const valid = new Set(['pending', 'in_progress', 'done', 'blocked']);
  const inProgress = data.features.filter(f => f.status === 'in_progress');
  if (inProgress.length > 1) {
    console.log(`[FAIL]  Hay ${inProgress.length} features en in_progress (máximo 1)`);
    process.exit(1);
  }
  for (const f of data.features) {
    if (!valid.has(f.status)) {
      console.log(`[FAIL]  Estado inválido en feature ${f.id}: ${f.status}`);
      process.exit(1);
    }
  }
  console.log(`[OK]    feature_list.json válido (${data.features.length} features)`);
} catch (e) {
  console.log(`[FAIL]  feature_list.json inválido: ${e.message}`);
  process.exit(1);
}
JS
if [ $? -ne 0 ]; then EXIT_CODE=1; fi

echo ""
echo "── 5. Chequeo de sintaxis (node --check) ───────────────"

SYNTAX_FAIL=0
if [ -d "src" ]; then
  while IFS= read -r -d '' f; do
    if ! node --check "$f" 2>/tmp/labcontrol_syntax.log; then
      fail "Error de sintaxis en $f"; tail -5 /tmp/labcontrol_syntax.log; SYNTAX_FAIL=1
    fi
  done < <(find src -name '*.js' ! -name '*.test.js' -print0)
fi
if [ -f "index.js" ]; then
  node --check index.js || SYNTAX_FAIL=1
fi
if [ "$SYNTAX_FAIL" -eq 0 ]; then
  ok "Sin errores de sintaxis en src/ e index.js"
else
  EXIT_CODE=1
fi

echo ""
echo "── 6. Tests (node:test) ────────────────────────────────"
if npm test >/tmp/labcontrol_test.log 2>&1; then
  ok "$(grep -E '^# (pass|fail)' /tmp/labcontrol_test.log | tr '\n' ' ' || echo 'Todos los tests pasan')"
else
  fail "Hay tests rotos — revisa /tmp/labcontrol_test.log"; tail -25 /tmp/labcontrol_test.log; EXIT_CODE=1
fi

echo ""
echo "── 7. Resumen ──────────────────────────────────────────"
if [ $EXIT_CODE -eq 0 ]; then
  ok "Entorno listo. Puedes empezar a trabajar."
else
  fail "Entorno NO está listo. Resuelve los errores antes de avanzar."
fi
exit $EXIT_CODE
