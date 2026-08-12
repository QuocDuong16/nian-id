#!/usr/bin/env bash
# Production observability smoke test.
#
# Verifies the observability contract against the production Compose stack:
#   - the public gateway (Caddy) answers /metrics and every subpath with 404
#     (the scrape endpoint must stay private to the Docker network)
#   - the scrape endpoint answers 200 inside the Docker network, with the
#     Prometheus RED metrics in the body
#   - ordinary public traffic still reaches the app through the gateway
#
# Requires the production stack to be running:
#   make docker-up        # or: docker compose -f compose.prod.yml --env-file .env.production up -d --build
#
# Modes (SMOKE_MODE, default "host"):
#   host     reach the public gateway through its host-published port
#            (PUBLIC_HOST defaults to 127.0.0.1; PUBLIC_PORT is parsed from
#            compose.prod.yml). This is the local `make smoke` path and also
#            exercises the host port mapping.
#   network  reach the public gateway from inside the compose network via a
#            temporary curl container (CURL_IMAGE), so no host port is
#            published or needed. Use this on shared Docker daemons where
#            fixed host ports would collide across concurrent CI jobs.
#
# Environment:
#   SMOKE_MODE      host (default) | network
#   PUBLIC_HOST     host mode only; defaults to 127.0.0.1
#   CURL            host mode only; the curl binary (default "curl")
#   CURL_IMAGE      network mode only; defaults to curlimages/curl:8.13.0
set -Eeuo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$DIR/compose.prod.yml"
ENV_FILE="$DIR/.env.production"
SMOKE_MODE="${SMOKE_MODE:-host}"
PUBLIC_HOST="${PUBLIC_HOST:-127.0.0.1}"
CURL="${CURL:-curl}"
CURL_IMAGE="${CURL_IMAGE:-curlimages/curl:8.13.0}"
failures=0

say() { printf '%s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*"; failures=$((failures + 1)); }

if [ ! -f "$COMPOSE_FILE" ]; then
  echo "Cannot find $COMPOSE_FILE" >&2
  exit 1
fi
if [ ! -f "$ENV_FILE" ]; then
  echo "Cannot find $ENV_FILE (copy .env.production.example first)" >&2
  exit 1
fi
if [ "$SMOKE_MODE" != "host" ] && [ "$SMOKE_MODE" != "network" ]; then
  echo "SMOKE_MODE must be 'host' or 'network', got '$SMOKE_MODE'." >&2
  exit 1
fi
if [ "$SMOKE_MODE" = "host" ] && ! command -v "$CURL" >/dev/null 2>&1; then
  echo "curl binary not found: $CURL (set CURL or use SMOKE_MODE=network)." >&2
  exit 1
fi

APP_DOMAIN="$(grep -E '^APP_DOMAIN=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
if [ -z "$APP_DOMAIN" ]; then
  echo "Cannot resolve APP_DOMAIN from $ENV_FILE." >&2
  exit 1
fi

# The public gateway inside the compose network; the curl container must join
# the same network, whose name is "<project>_default".
if [ "$SMOKE_MODE" = "network" ]; then
  project_name="${COMPOSE_PROJECT_NAME:-}"
  if [ -z "$project_name" ]; then
    project_name="$(docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" config 2>/dev/null \
      | sed -n 's/^name: //p' | head -1)"
  fi
  if [ -z "$project_name" ]; then
    echo "Cannot resolve the compose project name for the network mode." >&2
    exit 1
  fi
  NETWORK_NAME="${project_name}_default"
  if ! docker network inspect "$NETWORK_NAME" >/dev/null 2>&1; then
    echo "Docker network $NETWORK_NAME not found; is the stack running?" >&2
    exit 1
  fi
fi

# HTTP status of a path on the public gateway (Caddy), or empty on failure.
public_status() {
  local path="$1"
  if [ "$SMOKE_MODE" = "network" ]; then
    docker run --rm --network "$NETWORK_NAME" "$CURL_IMAGE" -sS -o /dev/null \
      -w '%{http_code}' -H "Host: $APP_DOMAIN" "http://caddy$path" 2>/dev/null || true
  else
    "$CURL" -sS -o /dev/null -w '%{http_code}' \
      -H "Host: $APP_DOMAIN" "http://$PUBLIC_HOST:$PUBLIC_PORT$path" 2>/dev/null || true
  fi
}

check_public_status() {
  # $1 = expected status, $2 = path, $3 = description
  local expected="$1" path="$2" description="$3" status
  status="$(public_status "$path")"
  if [ "$status" = "$expected" ]; then
    say "ok   public $path -> $status"
  else
    fail "public $path -> $status (expected $expected) — $description"
  fi
}

if [ "$SMOKE_MODE" = "network" ]; then
  PUBLIC_PORT="(in-network)"
else
  PUBLIC_PORT="$(grep -E '^[[:space:]]*- "[0-9]+:80"$' "$COMPOSE_FILE" | head -1 \
    | sed -E 's/.*"([0-9]+):80".*/\1/')"
  if [ -z "$PUBLIC_PORT" ]; then
    echo "Cannot resolve the Caddy host port from $COMPOSE_FILE." >&2
    exit 1
  fi
fi

if [ "$SMOKE_MODE" = "network" ]; then
  say "Smoke testing $APP_DOMAIN via http://caddy on the $NETWORK_NAME network"
else
  say "Smoke testing $APP_DOMAIN via http://$PUBLIC_HOST:$PUBLIC_PORT (Caddy gateway)"
fi

# The stack may still be starting (migrate -> app healthcheck); wait for the
# gateway to reach the app before asserting anything.
wait_for_app() {
  local attempt status
  for attempt in $(seq 1 60); do
    status="$(public_status "/api/health")"
    if [ "$status" = "200" ]; then
      return 0
    fi
    sleep 3
  done
  return 1
}
if ! wait_for_app; then
  echo "Timed out waiting for the stack (public /api/health not answering 200)." >&2
  echo "Run make docker-up first and check make docker-logs." >&2
  exit 1
fi
say "ok   stack is up (public /api/health -> 200)"
say ""

# --- Public gateway must never expose the scrape endpoint -------------------
check_public_status 404 "/metrics" "scrape endpoint is not public"
check_public_status 404 "/metrics/" "trailing-slash variant is not public"
check_public_status 404 "/metrics/nested" "subpaths are not public"
check_public_status 404 "/metrics/nested/deeper" "nested subpaths are not public"

# --- Ordinary public traffic still works ------------------------------------
check_public_status 200 "/api/health" "public traffic reaches the app"

# --- Scrape endpoint inside the Docker network ------------------------------
say ""
if ! docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps --status running \
    --format '{{.Service}}' | grep -qx 'app'; then
  fail "app service is not running"
else
  internal="$(
    docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T app node -e "
      fetch('http://localhost:3000/metrics')
        .then((r) => r.text().then((body) => ({ status: r.status, body })))
        .then(({ status, body }) => {
          console.log(JSON.stringify({ status, hasTotal: body.includes('http_requests_total'),
            hasDuration: body.includes('http_request_duration_seconds'),
            hasInflight: body.includes('http_requests_in_flight') }));
        })
        .catch((error) => { console.error(error); process.exit(1); });
    " 2>/dev/null
  )"
  internal_status="$(printf '%s' "$internal" | sed -n 's/.*"status":\([0-9]*\).*/\1/p')"
  internal_total="$(printf '%s' "$internal" | sed -n 's/.*"hasTotal":\(true\|false\).*/\1/p')"
  internal_duration="$(printf '%s' "$internal" | sed -n 's/.*"hasDuration":\(true\|false\).*/\1/p')"
  internal_inflight="$(printf '%s' "$internal" | sed -n 's/.*"hasInflight":\(true\|false\).*/\1/p')"
  if [ "$internal_status" = "200" ] && [ "$internal_total" = "true" ] \
      && [ "$internal_duration" = "true" ] && [ "$internal_inflight" = "true" ]; then
    say "ok   internal /metrics -> 200 (RED metrics present)"
  else
    fail "internal /metrics -> status=$internal_status total=$internal_total duration=$internal_duration inflight=$internal_inflight"
  fi
fi

say ""
if [ "$failures" -eq 0 ]; then
  say "All observability smoke checks passed."
else
  say "$failures observability smoke check(s) failed." >&2
  exit 1
fi
