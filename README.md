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
npm run db:migrate                 # applies prisma/migrations
npm run db:seed                    # seeds the 153 hand-authored exercises (incl. machine cardio) + a dev demo account
npm run db:import-repdb-exercises  # adds 282 exercises from the RepDB dataset, incl. stretches (435 total)
npm run db:seed-repdb              # attaches RepDB demonstration images to the hand-authored exercises
```

The two RepDB commands download the pinned, checksum-verified RepDB release on first run (cached in
`.cache/repdb/`) and are safe to re-run.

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
| `NEXT_PUBLIC_SPLINE_EXERCISE_SCENE_URL` | No | A published Spline (spline.design) scene's `.splinecode` URL for the exercise detail page's 3D muscle viewer. When unset, that viewer falls back to the built-in three.js mannequin (`MuscleViewer3D.tsx`) - no scene is faked. |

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
| `npm run db:seed-repdb` | Idempotently upsert RepDB exercise demonstration images (see Credits) |
| `npm run db:import-repdb-exercises` | Idempotently import the 282 RepDB exercises with their coaching text (`-- --check` validates without touching the DB) |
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
  seed-data/             # the 144 hand-authored exercises, grouped by muscle
  seed.ts
data/
  repdb-exercise-coaching/ # coaching text for the 282 RepDB-imported exercises, one file per area
scripts/                # RepDB image import, name mapping, and exercise import (see Credits)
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
- **Exercise.trackingType** decides how sets are measured, all in `src/lib/exercises/trackingType.ts`:

  | Type | Logged as | PR | Counts toward volume |
  |---|---|---|---|
  | `WEIGHT_REPS` | kg × reps | estimated 1RM (Epley) | yes |
  | `BODYWEIGHT_REPS` | reps, optional added kg | most reps, then more added kg | added kg only |
  | `ASSISTED_BODYWEIGHT` | reps, kg = assistance | most reps, then *less* assistance | no |
  | `DURATION` | seconds (`SetLog.durationSeconds`), optional kg | longest hold | no |
  | `WEIGHT_DISTANCE` | kg × meters (`SetLog.distanceMeters`) | heaviest load, then distance | no |
  | `TIME_DISTANCE` | minutes + optional km (stored as seconds / meters) | longest distance, then fastest time | no |

  A workout's target range (`targetRepMin/Max`) is read in the type's unit (reps, seconds, or
  meters), and newly added exercises get type-appropriate defaults (e.g. a plank starts at
  30-45 s). Timed holds get a start/stop hold timer in the active workout. Types are assigned by
  `assignTrackingType` (explicit lists for holds, carries, and assisted machines; no-external-load
  equipment means bodyweight reps) and can be changed per exercise in the admin editor.
- **PersonalRecord** rows are created automatically the moment a set beats the user's previous
  best for that exercise, by its tracking type - see `src/lib/progress/calculations.ts`.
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

- **Exercise media**: 392 of the 435 exercises have a real demonstration image (start/peak or a
  single still) from the RepDB free exercise dataset: all 282 imported exercises, plus 110 of the
  153 hand-authored ones. See Credits below and `npm run db:seed-repdb`. The 9 hand-authored
  machine-cardio exercises (treadmill, bikes, rower, elliptical, stair climber, sled push) have no
  image - RepDB has no machine cardio - and use the illustrated fallback card. No demo *video* is
  configured yet (no CDN/object storage; RepDB's looping animations are paid-tier only), so those
  43 exercises (and video generally) still show the "demonstration video coming soon"
  placeholder. The `ExerciseMedia` table and `MEDIA_BASE_URL` env var support wiring a real video
  pipeline the same way; no domain-model changes needed.
- **Apple sign-in**: env vars are documented and the provider list in `src/lib/auth.ts` is
  structured to add it the same way Google was added, but it isn't wired up (Apple's OAuth setup
  requires a paid developer account and a JWT-based client secret that couldn't be provisioned
  here).
- **Analytics**: events are captured and logged server-side (see the events list in
  `src/lib/analytics/events.ts`), but no third-party analytics provider is connected - wire one
  in behind `ANALYTICS_WRITE_KEY` when you have one.
- **Muscle visualization** layers three views, each gracefully optional: a data-driven flat SVG
  diagram (front/back body with per-muscle-group regions, always available), an optional per-
  exercise photorealistic illustration (admin-uploaded), and an interactive 3D mannequin built
  from primitives with `three.js`/`@react-three/fiber` (`MuscleViewer3D.tsx`, no downloaded
  asset). A published Spline (spline.design) scene can replace the 3D layer when
  `NEXT_PUBLIC_SPLINE_EXERCISE_SCENE_URL` is set - none of this is licensed anatomical art, and
  AGENT.md explicitly allows that as an interim media contract; swapping in real anatomical
  art/scenes later doesn't require any changes to the `Exercise` domain model.
- **Catalog size and sections**: 435 exercises in three sections (`Exercise.category`): 398
  Strength, 23 Mobility & Stretching, 14 Cardio. 153 are hand-authored in `prisma/seed-data`
  (including the 9 machine-cardio exercises in `cardio.ts`) and 282 are imported from RepDB by
  `scripts/import-repdb-exercises.ts`. The import skips RepDB records that duplicate an existing
  exercise and two neck rehab drills; every skip and its reason is listed in
  `scripts/repdb-exercise-mapping.ts`. Push/Pull/Legs only subdivides Strength - mobility and cardio
  use split "Other" and are browsed by section tab, or by searching words like "stretch" or
  "cardio". Workouts have no separate warm-up/cool-down blocks yet; stretches and cardio are placed
  by ordering them first or last, and default to short rest (stretches) or none (cardio).
- **AI-drafted coaching text**: RepDB provides names, descriptions, instructions, muscles, and
  equipment, but not breathing cues, common mistakes, safety notes, or "Why this exercise?". For
  the 282 imported exercises those were drafted with AI assistance, based on each exercise's
  RepDB data. They are stored in `data/repdb-exercise-coaching/`, validated by the import, and
  marked `contentOrigin = AI_DRAFTED`. Admins can filter them with "Needs review" at
  `/admin/exercises`; saving an exercise in the editor marks it `CURATED`, and later imports never
  overwrite curated text. RepDB's adductor work is grouped under Quads, and erector-spinae emphasis
  isn't shown, since the muscle taxonomy has no adductor or lower-back group.
- A few `npm audit` findings exist in `prisma`'s CLI tooling dependency chain
  (`@prisma/config` → `deepmerge-ts`, dev-time only, not shipped to the browser or server
  runtime). No fix is currently available without a breaking Prisma downgrade; monitor for an
  upstream patch.

## Credits

Exercise data by [RepDB](https://repdb.co/free-exercise-dataset), used in-app only under the
RepDB Free Tier License v1.0 (release `free-400-2026-07`, pinned in `scripts/repdb-shared.ts`).
Also shown in-app at `/about`. See `data/repdb-import-manifest.json` for the full import audit
trail and `data/repdb-mapping-review.md` for which exercises are matched vs. still pending
human review.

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
