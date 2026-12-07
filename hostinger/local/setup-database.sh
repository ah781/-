#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [ ! -f "$ROOT/.env" ]; then echo "Copy hostinger/.env.example to hostinger/.env and set unique passwords."; exit 1; fi
set -a
source "$ROOT/.env"
set +a
docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" up -d --wait
CONTAINER="$(docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" ps -q db)"
docker cp "$ROOT/schema.sql" "$CONTAINER:/tmp/suntree-schema.sql"
EXISTS="$(docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" exec -T db mariadb -N -u root -p"$DB_ROOT_PASSWORD" "$DB_NAME" -e "SHOW TABLES LIKE 'products'")"
if [ "$EXISTS" = "products" ]; then echo "Database schema already exists. To reset safely, back up the database first."; exit 0; fi
docker compose -f "$ROOT/docker-compose.yml" --env-file "$ROOT/.env" exec -T db sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE" -e "source /tmp/suntree-schema.sql"'
echo "MariaDB schema imported into $DB_NAME."
