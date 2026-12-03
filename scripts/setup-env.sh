#!/usr/bin/env bash
# Creates .env from .env.example with freshly generated secrets.
#
#   ./scripts/setup-env.sh           # refuses to overwrite an existing .env
#   ./scripts/setup-env.sh --force   # regenerate (existing MongoDB volume keeps the OLD
#                                    # passwords: run `docker compose down -v` afterwards)
#
# Secrets are hex (letters/digits only) because the Mongo passwords are embedded in a
# connection URI. Nothing is printed: the values only ever live in .env (git-ignored).
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -f .env ] && [ "${1:-}" != "--force" ]; then
  echo ".env already exists — keeping it. Use --force to regenerate." >&2
  exit 1
fi
command -v openssl >/dev/null || { echo "openssl is required" >&2; exit 1; }

secret() { openssl rand -hex "$1"; }

umask 077 # .env readable by the current user only
awk \
  -v root="$(secret 24)" \
  -v app="$(secret 24)" \
  -v jwt="$(secret 48)" '
  /^MONGO_ROOT_PASSWORD=/ { print "MONGO_ROOT_PASSWORD=" root; next }
  /^MONGO_APP_PASSWORD=/  { print "MONGO_APP_PASSWORD=" app;   next }
  /^JWT_SECRET=/          { print "JWT_SECRET=" jwt;           next }
  { print }
' .env.example > .env

echo "Created .env with generated secrets. Next: docker compose up -d --build --wait"
