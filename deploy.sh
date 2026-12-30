#!/usr/bin/env bash
# Runs on the server. Starts only the course; never touches other containers.
set -euo pipefail
cd "$(dirname "$0")"
export COURSE_PORT="${COURSE_PORT:-8080}"

running=$(docker compose ps -q web 2>/dev/null || true)
if [ -z "$running" ] && ss -Hltn "sport = :$COURSE_PORT" | grep -q .; then
    echo "Port $COURSE_PORT is already used by something else:"
    ss -ltnp "sport = :$COURSE_PORT"
    exit 1
fi

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
    ufw allow "$COURSE_PORT/tcp" >/dev/null
fi

docker compose up -d --force-recreate

for _ in $(seq 1 20); do
    if [ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$COURSE_PORT/app.js" || true)" = "200" ]; then
        docker compose ps
        echo "Course is up on port $COURSE_PORT"
        exit 0
    fi
    sleep 1
done
docker compose logs --tail=40 web
exit 1
