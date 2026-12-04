#!/usr/bin/env bash
# Runs on the server (called by .github/workflows/deploy.yml). Builds and (re)starts the stack.
set -euo pipefail
cd "$(dirname "$0")/.."

# Published ports (written by the workflow); Compose reads the same file.
set -a; [ -f .env ] && . ./.env; set +a
HTTP_PORT="${HTTP_PORT:-80}"
HTTPS_PORT="${HTTPS_PORT:-443}"

if ! command -v docker >/dev/null 2>&1; then
    echo "Docker not found - installing..."
    curl -fsSL https://get.docker.com | sh
fi

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
    ufw allow "$HTTP_PORT/tcp" >/dev/null
    ufw allow "$HTTPS_PORT/tcp" >/dev/null
    ufw allow "$HTTPS_PORT/udp" >/dev/null
fi

COMPOSE="docker compose -f docker-compose.prod.yml"

$COMPOSE up -d --build --remove-orphans
docker image prune -f >/dev/null

echo "Waiting for the site to respond..."
for _ in $(seq 1 45); do
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$HTTP_PORT/api/auth/me" || true)
    # 401 = backend reached through Caddy; 3xx = Caddy redirecting to HTTPS (domain mode)
    if [ "$code" = "401" ] || [[ "$code" =~ ^3 ]]; then
        $COMPOSE ps
        echo "Deploy OK (HTTP $code) - site on port $HTTP_PORT"
        exit 0
    fi
    sleep 2
done

echo "Site did not come up. Recent logs:"
$COMPOSE ps
$COMPOSE logs --tail=80 backend web
exit 1
