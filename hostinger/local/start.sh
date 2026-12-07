#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TOP="$(cd "$ROOT/.." && pwd)"
if [ ! -f "$ROOT/.env" ]; then echo "Set up hostinger/.env first."; exit 1; fi
set -a
source "$ROOT/.env"
set +a
(cd "$TOP/admin" && npm run build:hostinger)
(cd "$TOP/storefront" && npm run build:hostinger)
(cd "$ROOT" && npm install)
node --env-file="$ROOT/.env" "$ROOT/server/migrate.mjs"
echo "المتجر: http://localhost:3000"
echo "لوحة الإدارة: http://localhost:3000/admin"
exec node --env-file="$ROOT/.env" "$ROOT/server/main.mjs"
