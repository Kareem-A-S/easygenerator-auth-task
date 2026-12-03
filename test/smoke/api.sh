#!/usr/bin/env bash
# Smoke test for a RUNNING stack (local Docker, staging, prod). Safe to run anywhere:
# creates one throwaway account and uses only 3 auth attempts (well under the rate limits).
#
#   ./test/smoke/api.sh                      # default: http://localhost:8080 (docker compose)
#   ./test/smoke/api.sh https://staging.example.com
set -uo pipefail
BASE="${1:-http://localhost:8080}"; API="$BASE/api"
H=$(mktemp); B=$(mktemp); JAR=$(mktemp); trap 'rm -f "$H" "$B" "$JAR"' EXIT
pass=0; fail=0
check() { if eval "$2"; then echo "  PASS  $1"; pass=$((pass+1)); else echo "  FAIL  $1"; fail=$((fail+1)); fi; }
req() { curl -s -D "$H" -o "$B" -w '%{http_code}' "$@"; }
hdr() { grep -i "^$1:" "$H" | tr -d '\r'; }
body() { cat "$B"; }
EMAIL="smoke.$(date +%s).$RANDOM@example.com"; PASSWORD='Smoke-test-1!'

echo "Smoke test → $BASE"
echo "— health"
s=$(req "$API/health");  check "/api/health → 200" '[ "$s" = 200 ]'
s=$(req "$API/ready");   check "/api/ready → 200 (database reachable)" '[ "$s" = 200 ]'

echo "— security"
req "$API/health" >/dev/null
check "nosniff + CSP headers" 'hdr x-content-type-options | grep -q nosniff && hdr content-security-policy | grep -q .'
check "framework not advertised" '! hdr x-powered-by | grep -q .'
s=$(req -X POST -H 'Content-Type: application/x-www-form-urlencoded' --data 'email=a%40b.co&password=x' "$API/auth/signin")
check "HTML form post rejected (CSRF) → 415" '[ "$s" = 415 ]'
s=$(req -X POST -H 'Content-Type: application/json' -d '{"email":{"$ne":null},"password":"x"}' "$API/auth/signup")
check "NoSQL operator payload → 400" '[ "$s" = 400 ]'
s=$(req "$API/does-not-exist")
check "unknown route → 404 in the uniform error shape" '[ "$s" = 404 ] && body | grep -q "\"code\":\"NOT_FOUND\"" && body | grep -q requestId'
s=$(req "$API/users/me"); check "protected endpoint without session → 401" '[ "$s" = 401 ]'

echo "— auth journey (3 auth calls)"
s=$(req -c "$JAR" -X POST -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"name\":\"Smoke Test\",\"password\":\"$PASSWORD\"}" "$API/auth/signup")
check "sign up → 201" '[ "$s" = 201 ]'
check "cookie is HttpOnly + SameSite=Strict, token not in body" 'hdr set-cookie | grep -q HttpOnly && hdr set-cookie | grep -q "SameSite=Strict" && ! body | grep -qi token'
s=$(req -b "$JAR" "$API/users/me"); check "GET /users/me with cookie → 200" '[ "$s" = 200 ] && body | grep -q "$EMAIL"'
s=$(req -b "$JAR" -c "$JAR" -X POST "$API/auth/logout"); check "logout → 204" '[ "$s" = 204 ]'
s=$(req -b "$JAR" "$API/users/me"); check "after logout → 401" '[ "$s" = 401 ]'
s=$(req -X POST -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"Wrong-pass1!\"}" "$API/auth/signin")
check "wrong password → 401 INVALID_CREDENTIALS" '[ "$s" = 401 ] && body | grep -q INVALID_CREDENTIALS'
s=$(req -c "$JAR" -X POST -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" "$API/auth/signin")
check "sign in → 200" '[ "$s" = 200 ]'

echo; echo "RESULT: $pass passed, $fail failed"; [ "$fail" = 0 ]
