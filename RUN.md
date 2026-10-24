# Running Fitness Gym Companion Locally

Step-by-step instructions to get the app running on your machine. For architecture and
feature docs, see `README.md`.

## Quick start with Docker (one command)

Runs PostgreSQL **and** the app in containers, always built from your current code:

```bash
docker compose up        # add -d to run in the background
```

Open **http://localhost:4200**. On every `up`, the app image is rebuilt from the working tree
(`pull_policy: build`), then the container applies migrations, runs the idempotent seeds
(catalog, demo account, RepDB import) and starts the production server. No `.env` is
required; if one exists, its optional keys (OAuth, SMTP, ...) are passed through, and
`DATABASE_URL` is overridden to point at the `postgres` service.

- Port 4200 busy (e.g. `npm run dev` is running)? `APP_PORT=4300 docker compose up`
- Skip startup seeding: `SEED_ON_START=false`; skip only the demo account or RepDB import:
  `SEED_DEMO_USER=false` / `SEED_REPDB=false`
- Stop: `docker compose down` (add `-v` to wipe the database)

The steps below are for running the app directly with Node instead.

## Prerequisites

- Node.js 20+
- Docker Desktop (running) - used for the local PostgreSQL database
- npm

## 1. Install dependencies

```bash
npm install
```

## 2. Configure environment variables

Copy the example file:

```bash
cp .env.example .env
```

Generate a real `AUTH_SECRET` and paste it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

The rest of `.env.example`'s defaults work out of the box for local development:

- `DATABASE_URL` already points at the Docker Postgres container started in step 3
  (`localhost:5433`, not the default 5432, to avoid clashing with any other local Postgres).
- `NEXTAUTH_URL` should stay `http://localhost:4200` unless you run the app on a different
  port (see the note at the bottom if you do).
- Google OAuth, Apple OAuth, media CDN, and analytics keys are all optional - leave them
  blank to run with email/password auth only and no external services.

## 3. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL 16 in a container named `fgc-postgres`, exposed on
`localhost:5433`. Check it came up healthy:

```bash
docker ps --filter name=fgc-postgres
```

## 4. Run database migrations

```bash
npm run db:migrate
```

This applies everything in `prisma/migrations/` and generates the Prisma client.

## 5. Seed the database

```bash
npm run db:seed
```

This populates the 153 hand-authored exercises. To grow the catalog to 435 exercises (strength,
mobility & stretching, and cardio) with
demonstration images, also run:

```bash
npm run db:import-repdb-exercises
npm run db:seed-repdb
```

Both download the pinned RepDB dataset on first run (checksum-verified, cached in `.cache/repdb/`)
and are safe to re-run.

In non-production environments the seed
also creates a demo account so you can log in immediately without registering:

```
email:    demo@fitnessgymcompanion.dev
password: DemoPass123!
```

This demo account is also an admin, so `/admin` is reachable right away.

## 6. Start the app

```bash
npm run dev
```

Open **http://localhost:4200**.

- Browse `/exercises` as a guest - no login required.
- Sign in with the demo account above (or register a new one) to build workouts, log sets,
  and see progress/history.

---

## Everyday commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build && npm run start` | Run a production build locally |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run test` | Unit + integration tests (needs the DB running - step 3) |
| `npm run test:e2e` | Playwright E2E tests (builds and boots the app itself on port 3100) |
| `npm run db:studio` | Open Prisma Studio to browse/edit the database visually |
| `docker compose down` | Stop the database container (add `-v` to also wipe its data) |

## Troubleshooting

- **`Error: P1001: Can't reach database server`** - Docker isn't running, or the container
  isn't up yet. Run `docker compose up -d` and wait a few seconds, then retry.
- **Port 5433 already in use** - another project is using it. Either stop that container, or
  change the host port in `docker-compose.yml` (the `"5433:5432"` line) and update
  `DATABASE_URL` in `.env` to match.
- **Port 4200 already in use** - run on a different port with `npm run dev -- -p 3100`. If
  you do, also update `NEXTAUTH_URL` in `.env` to match (e.g. `http://localhost:3100`),
  otherwise sign-in will fail with an auth error.
- **Google sign-in button doesn't appear** - it only renders when both `AUTH_GOOGLE_ID` and
  `AUTH_GOOGLE_SECRET` are set in `.env`. This is expected when left blank.
- **Seed says "Demo user already exists, skipping"** - the demo account persists across
  `npm run db:seed` re-runs; this is normal, not an error.
