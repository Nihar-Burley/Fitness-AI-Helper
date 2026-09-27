# Application Pages

The app has **23 pages**, counted from the `page.tsx` files under `src/app` (Next.js App Router).

Routes marked _dynamic_ contain `[id]` or `[slug]` and serve many URLs from one page file.

## Public / Auth (6)

| Route | File | Notes |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Landing page |
| `/about` | `src/app/about/page.tsx` | |
| `/login` | `src/app/login/page.tsx` | |
| `/register` | `src/app/register/page.tsx` | |
| `/forgot-password` | `src/app/forgot-password/page.tsx` | |
| `/reset-password` | `src/app/reset-password/page.tsx` | |

## Exercises (2)

| Route | File | Notes |
| --- | --- | --- |
| `/exercises` | `src/app/exercises/page.tsx` | Exercise catalog |
| `/exercises/[slug]` | `src/app/exercises/[slug]/page.tsx` | Exercise detail (dynamic) |

## Workouts (6)

| Route | File | Notes |
| --- | --- | --- |
| `/workouts` | `src/app/workouts/page.tsx` | |
| `/workouts/new` | `src/app/workouts/new/page.tsx` | |
| `/workouts/[id]` | `src/app/workouts/[id]/page.tsx` | Dynamic |
| `/workouts/templates` | `src/app/workouts/templates/page.tsx` | |
| `/workouts/calendar` | `src/app/workouts/calendar/page.tsx` | |
| `/workout/session/[id]` | `src/app/workout/session/[id]/page.tsx` | Active workout session (dynamic) |

## History (2)

| Route | File | Notes |
| --- | --- | --- |
| `/history` | `src/app/history/page.tsx` | |
| `/history/[id]` | `src/app/history/[id]/page.tsx` | Dynamic |

## Progress (2)

| Route | File | Notes |
| --- | --- | --- |
| `/progress` | `src/app/progress/page.tsx` | |
| `/progress/exercise/[slug]` | `src/app/progress/exercise/[slug]/page.tsx` | Dynamic |

## Profile (1)

| Route | File | Notes |
| --- | --- | --- |
| `/profile` | `src/app/profile/page.tsx` | |

## Admin (4)

| Route | File | Notes |
| --- | --- | --- |
| `/admin` | `src/app/admin/page.tsx` | |
| `/admin/exercises` | `src/app/admin/exercises/page.tsx` | |
| `/admin/exercises/new` | `src/app/admin/exercises/new/page.tsx` | |
| `/admin/exercises/[id]/edit` | `src/app/admin/exercises/[id]/edit/page.tsx` | Dynamic |

## Special Screens (not counted above)

| File | Purpose |
| --- | --- |
| `src/app/not-found.tsx` | 404 page |
| `src/app/error.tsx` | Error boundary |
