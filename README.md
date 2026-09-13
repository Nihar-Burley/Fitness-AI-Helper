# Fitness Gym Companion

> **See it. Learn it. Lift it. Track it.**
> The fastest visual exercise companion for the gym.

A mobile-first fitness platform combining a visual exercise encyclopedia, custom workout
building, active-workout logging, history, progress tracking, and offline gym usage. Built
per `PRD.md` and `AGENT.md`.

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript** (strict)
- **Tailwind CSS v4** for styling, with a `dark` and a high-contrast **Gym Mode** theme variant
- **PostgreSQL** + **Prisma 6** ORM
- **Auth.js (NextAuth v5)** - email/password credentials + optional Google OAuth
- **dnd-kit** for accessible drag-and-drop workout reordering (with up/down button fallback)
- **Recharts** for progress charts
- **idb** (IndexedDB) + a custom sync manager for offline set logging
- **Vitest** (unit/integration) + **Playwright** (E2E)

## Getting started

### 1. Prerequisites

- Node.js 20+
- Docker (for local PostgreSQL) - or point `DATABASE_URL` at your own Postgres instance

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Generate a real `AUTH_SECRET` (or the value in `.env.example` is fine for local dev):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

See [Environment variables](#environment-variables) below for what everything does.

### 4. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL 16 on `localhost:5433` (chosen to avoid clashing with a default local
Postgres on 5432).

### 5. Run migrations and seed data

```bash
npm run db:migrate   # applies prisma/migrations
npm run db:seed      # seeds ~144 exercises + (in development) a demo account
```

The seed script always populates the exercise catalog. In non-production environments it also
creates a demo account for local testing:

```
email:    demo@fitnessgymcompanion.dev
password: DemoPass123!
```

This demo user is also flagged as an admin, so you can explore `/admin` immediately.

### 6. Run the app

```bash
npm run dev
```

Visit `http://localhost:3000`.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string |
| `AUTH_SECRET` | Yes | Session/JWT signing secret for Auth.js |
| `NEXTAUTH_URL` | Yes | Base URL of the app (must match where it's actually served) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | No | Enables "Continue with Google" when both are set |
| `AUTH_APPLE_ID` / `AUTH_APPLE_SECRET` | No | Reserved for Apple sign-in (not wired up - see Known limitations) |
| `MEDIA_BASE_URL` | No | Base URL for a CDN/object-store serving exercise demo videos/images. When unset, exercise pages show a graceful "coming soon" placeholder instead of fake media. |
| `ANALYTICS_WRITE_KEY` | No | Where a real analytics provider (Segment/PostHog/etc.) would be wired in. When unset, product events are only logged server-side (see `src/app/api/analytics/events/route.ts`). |

Never commit `.env` - it's git-ignored. `.env.example` is the template.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm run test` | Vitest unit + integration tests (requires the dev DB running) |
| `npm run test:e2e` | Playwright E2E tests (builds and boots the app itself) |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Seed the exercise catalog (+ demo user outside production) |
| `npm run db:studio` | Prisma Studio, for browsing the database |

## Architecture

```
src/
  app/                # Next.js App Router routes (pages + API routes)
  components/          # UI, feature components (exercise, workout, muscle-map, progress, admin...)
  lib/
    auth.ts            # Auth.js configuration
    prisma.ts          # Prisma client singleton
    exercises/          # taxonomy, search/filter, substitutes, instruction templates
    workouts/           # ownership checks, duration estimate, starter templates
    progress/           # volume/1RM/PR calculations, progression suggestions
    offline/            # IndexedDB queue + sync manager for offline set logging
    validation/          # zod schemas for every mutation
    analytics/           # minimal event tracking
  middleware -> proxy.ts # route protection (guests can browse; private routes require auth)
prisma/
  schema.prisma         # full data model
  seed-data/             # the 144-exercise seed dataset, grouped by muscle
  seed.ts
e2e/                    # Playwright specs (guest browsing, full core loop, mobile layout)
tests/integration/       # API route integration tests against a real Postgres instance
```

### Data model highlights (see `prisma/schema.prisma`)

- **Exercise** (global library) is completely separate from **Workout** (a user's template).
- **WorkoutExercise** rows are the *editable plan* - add/remove/reorder/replace freely.
- **WorkoutSession** + **SessionExercise** + **SetLog** are an *immutable snapshot* taken the
  moment a workout is started. Deleting or editing a `WorkoutExercise` (or even the whole
  `Workout`) never touches past sessions - `SessionExercise` stores its own copy of the exercise
  name and prescription, and only references the exercise for display/substitution linkage.
- **PersonalRecord** rows are created automatically the moment a set beats the user's previous
  best estimated 1RM for that exercise (Epley formula) - see `src/lib/progress/calculations.ts`.
- Exercise substitution supports curated links (`ExerciseSubstitute`, seeded for the most common
  exercises) with an algorithmic fallback (same primary muscle + movement pattern, different
  equipment) so every exercise always has actionable alternatives.

### Offline sync

Set logging, session start, and session completion all go through `src/lib/offline/*`:

1. The UI updates optimistically and attempts the real request immediately.
2. If it fails (offline, or any network error), the mutation is queued in IndexedDB with a
   client-generated id.
3. Every API route that accepts a `clientId` (workout session start, set logging) dedupes on
   that id, so a retried/queued operation can never create a duplicate record.
3. A `SyncManager` listens for the `online` event (and polls every 20s as a safety net) and
   replays the queue in order.
4. `SyncStatusBadge` shows Online / Offline / Syncing / Synced / Sync failed (with retry) per the
   PRD's offline UX spec.

## Known limitations / remaining configuration

- **Exercise media**: no CDN/object storage is configured, so exercise pages show a clear
  "demonstration video coming soon" placeholder instead of fake video. The `ExerciseMedia` table
  and `MEDIA_BASE_URL` env var are in place - wiring a real asset pipeline just means populating
  that table and setting the env var; no domain-model changes needed.
- **Apple sign-in**: env vars are documented and the provider list in `src/lib/auth.ts` is
  structured to add it the same way Google was added, but it isn't wired up (Apple's OAuth setup
  requires a paid developer account and a JWT-based client secret that couldn't be provisioned
  here).
- **Analytics**: events are captured and logged server-side (see the events list in
  `src/lib/analytics/events.ts`), but no third-party analytics provider is connected - wire one
  in behind `ANALYTICS_WRITE_KEY` when you have one.
- **Muscle visualization** uses a data-driven custom SVG diagram (front/back body with
  per-muscle-group regions), not licensed anatomical art or a 3D model - AGENT.md explicitly
  allows this as an interim media contract; swapping in real anatomical art later doesn't require
  any changes to the `Exercise` domain model.
- **Seed catalog size**: 144 real, fully classified exercises across every muscle group /
  equipment type / PPL category (PRD's target range is ~150-300). The architecture (and admin
  CRUD) supports growing this to thousands without changes.
- A few `npm audit` findings exist in `prisma`'s CLI tooling dependency chain
  (`@prisma/config` → `deepmerge-ts`, dev-time only, not shipped to the browser or server
  runtime). No fix is currently available without a breaking Prisma downgrade; monitor for an
  upstream patch.

## Testing

- **Unit** (`src/**/*.test.ts`): 1RM/volume/PR-detection math, progressive-overload suggestion
  logic, search/filter query building, instruction-template generation, slug generation, workout
  duration estimation.
- **Integration** (`tests/integration/*.test.ts`, run against the real dev Postgres): workout
  CRUD + add/reorder/edit/remove (and confirms the removed exercise's global record is
  untouched), and the full session lifecycle - start → log sets → PR detection → complete →
  confirms history survives deleting the exercise from the template afterward.
- **E2E** (`e2e/*.spec.ts`, Playwright against a real production build): guest search → exercise
  detail → login-gated add-to-workout; full signed-up-user loop (register → build workout → add
  exercises → start → log sets → rest timer → finish → history → progress); a mobile-viewport
  layout check (no horizontal overflow, bottom nav present).

Run `npm run test` and `npm run test:e2e` - both were green as of the last verification pass.
