#!/bin/sh
# Container startup: apply migrations, seed (all steps are idempotent), then start Next.js.
set -e

echo "[startup] Applying database migrations..."
npx prisma migrate deploy

if [ "${SEED_ON_START:-true}" = "true" ]; then
  echo "[startup] Seeding exercise catalog..."
  if [ "${SEED_DEMO_USER:-true}" = "true" ]; then
    # The seed only creates the demo account outside production.
    NODE_ENV=development npx tsx prisma/seed.ts
  else
    npx tsx prisma/seed.ts
  fi

  if [ "${SEED_REPDB:-true}" = "true" ]; then
    echo "[startup] Importing RepDB exercises and media..."
    npx tsx scripts/import-repdb-exercises.ts
    npx tsx scripts/seed-repdb-media.ts
  fi
fi

echo "[startup] Starting app on port ${PORT:-4200}..."
exec npx next start -p "${PORT:-4200}" -H 0.0.0.0
