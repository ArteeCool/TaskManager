#!/usr/bin/env bash
# Runs on the server (called by deploy/copy-db.ps1).
# Replaces the production database with a dump and copies uploaded images into the backend.
#   usage: restore-db.sh <dump.sql> [images.tgz]
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; [ -f .env ] && . ./.env; set +a

DUMP="$1"
IMAGES="${2:-}"
C="docker compose -f docker-compose.prod.yml"

[ -f "$DUMP" ] || { echo "Dump not found: $DUMP"; exit 1; }
[ -f .env.production ] || { echo "No .env.production here - run the GitHub deploy first."; exit 1; }
PUBLIC_URL=$(grep -E '^SERVER_URL=' .env.production | cut -d= -f2- | tr -d "'\"")

$C up -d db
for _ in $(seq 1 30); do
    $C exec -T db pg_isready -U postgres -d task_manager >/dev/null 2>&1 && break
    sleep 2
done

echo "Stopping backend..."
$C stop backend

echo "Restoring database..."
$C exec -T db psql -U postgres -d task_manager -v ON_ERROR_STOP=1 -q < "$DUMP"

echo "Pointing avatar URLs at $PUBLIC_URL ..."
$C exec -T db psql -U postgres -d task_manager -v ON_ERROR_STOP=1 -q -c \
    "UPDATE users SET avatarurl = regexp_replace(avatarurl, '^https?://[^/]+/api/images/', '${PUBLIC_URL}/api/images/');"

$C start backend

if [ -n "$IMAGES" ] && [ -f "$IMAGES" ]; then
    echo "Copying uploaded images..."
    $C exec -T backend tar xzf - -C /app/images < "$IMAGES"
fi
$C exec -T db psql -U postgres -d task_manager -tA -c \
    "SELECT 'users=' || (SELECT count(*) FROM users) || ' boards=' || (SELECT count(*) FROM boards) || ' tasks=' || (SELECT count(*) FROM tasks) || ' comments=' || (SELECT count(*) FROM comments);"
echo "Database copied."
