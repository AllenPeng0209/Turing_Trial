#!/usr/bin/env bash
set -euo pipefail

MIGRATIONS_DIR="$(cd "$(dirname "$0")/.." && pwd)/backend/migrations"
: "${DATABASE_URL:?DATABASE_URL is required (e.g. postgres://user:pass@localhost:5432/turing_trial)}"

if ! command -v psql >/dev/null 2>&1; then
  echo "psql command not found. Please install PostgreSQL client tools." >&2
  exit 1
fi

for file in $(ls "$MIGRATIONS_DIR"/*.sql | sort); do
  echo "Applying migration: $(basename "$file")"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$file"
done

echo "All migrations applied successfully."
