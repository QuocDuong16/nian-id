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
# Override the HTTP client command with CURL (defaults to curl) for
# environments without curl, e.g. CURL="docker run --rm curlimages/curl".
set -Eeuo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$DIR/compose.prod.yml"
ENV_FILE="$DIR/.env.production"
CURL="${CURL:-curl}"
failures=0

say() { printf '%s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*"; failures=$((failures + 1)); }

check_public_status() {
  # $1 = expected status, $2 = path, $3 = description
  local expected="$1" path="$2" description="$3" status
  status="$("$CURL" -sS -o /dev/null -w '%{http_code}' \
    -H "Host: $APP_DOMAIN" "http://127.0.0.1:$PUBLIC_PORT$path")"
  if [ "$status" = "$expected" ]; then
    say "ok   public $path -> $status"
  else
    fail "public $path -> $status (expected $expected) — $description"
  fi
}

if [ ! -f "$COMPOSE_FILE" ]; then
  echo "Cannot find $COMPOSE_FILE" >&2
  exit 1
fi
if [ ! -f "$ENV_FILE" ]; then
  echo "Cannot find $ENV_FILE (copy .env.production.example first)" >&2
  exit 1
fi
if ! command -v "$(printf '%s' "$CURL" | awk '{print $1}')" >/dev/null 2>&1; then
  echo "HTTP client not found: $CURL" >&2
  exit 1
fi

APP_DOMAIN="$(grep -E '^APP_DOMAIN=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
PUBLIC_PORT="$(grep -E '^[[:space:]]*- "[0-9]+:80"$' "$COMPOSE_FILE" | head -1 \
  | sed -E 's/.*"([0-9]+):80".*/\1/')"

if [ -z "$APP_DOMAIN" ] || [ -z "$PUBLIC_PORT" ]; then
  echo "Cannot resolve APP_DOMAIN or the Caddy host port from the compose stack." >&2
  exit 1
fi

say "Smoke testing $APP_DOMAIN via http://127.0.0.1:$PUBLIC_PORT (Caddy gateway)"

# The stack may still be starting (migrate -> app healthcheck); wait for the
# gateway to reach the app before asserting anything.
wait_for_app() {
  local attempt status
  for attempt in $(seq 1 60); do
    status="$("$CURL" -sS -o /dev/null -w '%{http_code}' \
      -H "Host: $APP_DOMAIN" "http://127.0.0.1:$PUBLIC_PORT/api/health" 2>/dev/null || true)"
    if [ "$status" = "200" ]; then
      return 0
    fi
    sleep 3
  done
  return 1
}
if ! wait_for_app; then
  echo "Timed out waiting for the stack at http://127.0.0.1:$PUBLIC_PORT (public /api/health)." >&2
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
