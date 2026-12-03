#!/usr/bin/env bash
# Checks specific to the docker compose deployment (nginx in front, isolated backend/DB).
# Run after `docker compose up -d` from the repo root. Uses 6 sign-in attempts (it proves
# the rate limit can't be bypassed), so wait a minute before signing in by hand afterwards.
set -uo pipefail
W="${1:-http://127.0.0.1:8080}"
H=$(mktemp); trap 'rm -f "$H"' EXIT
pass=0; fail=0
check() { if eval "$2"; then echo "  PASS  $1"; pass=$((pass+1)); else echo "  FAIL  $1"; fail=$((fail+1)); fi; }
hdr() { grep -i "^$1:" "$H" | tr -d '\r'; }
get() { curl -s -D "$H" -o /dev/null -w '%{http_code}' "$@"; }

echo "Docker/nginx checks → $W"
echo "— isolation"
if docker compose ps --format '{{.Ports}}' backend 2>/dev/null | grep -q '3000->'; then
  echo "  SKIP  backend port check (dev overlay is publishing :3000)"
else
  check "backend not reachable from the host" '! curl -s --max-time 2 -o /dev/null 127.0.0.1:3000'
fi
check "nginx runs as non-root" '[ "$(docker exec easygenerator-web id -u)" != 0 ]'
check "backend runs as non-root" '[ "$(docker exec easygenerator-backend id -u)" != 0 ]'

echo "— SPA serving & caching"
s=$(get "$W/");                check "/ → 200, index.html not cached" '[ "$s" = 200 ] && hdr cache-control | grep -q no-cache'
s=$(get "$W/app/deep/link");   check "deep link → 200 (SPA fallback)" '[ "$s" = 200 ]'
ASSET=$(curl -s "$W/" | grep -o '/assets/[^"]*\.js' | head -1)
s=$(get -H 'Accept-Encoding: gzip' "$W$ASSET")
check "hashed asset: 1-year immutable cache + gzip" 'hdr cache-control | grep -q "max-age=31536000, immutable" && hdr content-encoding | grep -q gzip'
s=$(get "$W/assets/missing.js"); check "missing asset → 404 (not index.html)" '[ "$s" = 404 ]'

echo "— web security headers"
get "$W/signin" >/dev/null
check "strict CSP (self only, no unsafe-eval, no framing)" 'hdr content-security-policy | grep -q "script-src '"'"'self'"'"'" && ! hdr content-security-policy | grep -q unsafe-eval && hdr content-security-policy | grep -q "frame-ancestors '"'"'none'"'"'"'
check "X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy" 'hdr x-frame-options | grep -q DENY && hdr x-content-type-options | grep -q nosniff && hdr referrer-policy | grep -q . && hdr permissions-policy | grep -q .'
check "nginx version hidden" '! hdr server | grep -q "[0-9]"'
get "$W$ASSET" >/dev/null; check "security headers on assets too" 'hdr content-security-policy | grep -q default-src'
get "$W/api/health" >/dev/null; check "API: CSP sent exactly once (helmet only)" '[ "$(grep -ci "^content-security-policy:" "$H")" = 1 ]'
s=$(get "$W/api/docs/");     check "API docs (Swagger) reachable through nginx" '[ "$s" = 200 ] && hdr content-type | grep -q text/html'
s=$(get "$W/api/docs/swagger-ui-bundle.js"); check "API docs assets served" '[ "$s" = 200 ]'
s=$(get -X POST -H 'Content-Type: application/json' -d "{\"x\":\"$(head -c 20000 /dev/zero | tr '\0' a)\"}" "$W/api/auth/signin")
check "oversized body stopped at the edge → 413" '[ "$s" = 413 ]'

echo "— real client IP (rate limiting can't be bypassed by spoofing X-Forwarded-For)"
codes=""; for i in 1 2 3 4 5 6; do
  codes="$codes $(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -H "X-Forwarded-For: 10.66.$i.$i" -d '{"email":"spoof-test@example.com","password":"Wrong-pass1!"}' "$W/api/auth/signin")"
done
echo "  INFO  6 attempts, each with a different fake IP:$codes"
check "6th attempt → 429 despite spoofed IPs" '[ "${codes##* }" = 429 ]'

echo; echo "RESULT: $pass passed, $fail failed"; [ "$fail" = 0 ]
