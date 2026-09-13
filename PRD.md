# PRD.md

# Fitness Gym Companion --- Product Requirements Document

## 1. Product Overview

### Working Product Name

Fitness Gym Companion

### Product Vision

Build a fast, visual, mobile-first fitness platform that helps a person
answer four questions immediately:

1.  What exercise should I do?
2.  Which muscles does it target?
3.  How do I perform it correctly?
4.  What did I lift last time, and how am I progressing?

The application combines an exercise encyclopedia with custom workout
planning, active workout logging, history, progress tracking, and
offline gym usage.

------------------------------------------------------------------------

# 2. Goals

## Primary Goals

### G1 --- Exercise discovery

Users can quickly discover exercises by: - Push - Pull - Legs - Muscle -
Equipment - Difficulty - Movement pattern

### G2 --- Visual exercise education

Each exercise has a short animation/3D demonstration and a muscle-target
visualization.

### G3 --- Correct execution

Each exercise provides concise setup, execution, breathing, common
mistakes, and safety/form guidance.

### G4 --- Workout customization

Authenticated users can create their own workout schedules and modify
them whenever they want.

### G5 --- Workout tracking

Users can log weight and reps for every set and preserve date-wise
history.

### G6 --- Progress

Users can see strength, volume, frequency, and PR progression.

### G7 --- Gym reliability

Users can continue their saved workout and logging flow when internet
connectivity is unavailable.

------------------------------------------------------------------------

# 3. Non-Goals for P0/P1

Do NOT make these part of the initial scope:

-   Social feed
-   Followers
-   Messaging
-   Community comments
-   AI personal trainer
-   Voice commands
-   Wearable integrations
-   Nutrition tracking
-   Medical diagnosis
-   Injury diagnosis
-   Advanced coaching marketplace

These may be considered later.

------------------------------------------------------------------------

# 4. Target Users

## User Type A --- Beginner

Needs: - easy exercise discovery - clear instructions - simple form
guidance - beginner-friendly alternatives - simple workout templates

## User Type B --- Regular Gym User

Needs: - fast exercise lookup - target-muscle confirmation - previous
weight/reps - fast set logging - workout history - progression tracking

## User Type C --- Advanced User

Needs: - custom routines - detailed set/rep/weight tracking - exercise
substitutions - volume and PR analytics - flexible workout editing

------------------------------------------------------------------------

# 5. Core User Journey

``` text
Open application
      ↓
Search/Browse exercise
      ↓
View 3D demo + target muscles
      ↓
Read form instructions
      ↓
Add exercise to workout
      ↓
Create/save workout
      ↓
Start workout
      ↓
See previous performance
      ↓
Log sets
      ↓
Rest timer
      ↓
Complete workout
      ↓
History + Progress
      ↓
Return next workout
```

This loop is the primary retention loop.

------------------------------------------------------------------------

# 6. Information Architecture

## Main navigation

### Home

-   Today's workout
-   Quick muscle categories
-   Recent exercises
-   Progress snapshot

### Exercises

-   Search
-   Push
-   Pull
-   Legs
-   Muscle
-   Equipment
-   Difficulty
-   Movement

### Workouts

-   My workouts
-   Create workout
-   Workout templates

### Workout

-   Active workout
-   Current exercise
-   Sets
-   Rest timer

### Progress

-   Exercise progress
-   Workout history
-   PRs
-   Volume

### Profile

-   Account
-   Preferences
-   Offline/sync status
-   Logout

------------------------------------------------------------------------

# 7. P0 Requirements

## P0.1 Exercise Library

The application must contain a structured exercise library.

Each exercise must include:

-   name
-   description
-   PPL classification
-   muscle classification
-   primary muscle
-   secondary muscles
-   equipment
-   difficulty
-   movement pattern
-   animation/media
-   setup
-   execution
-   breathing
-   common mistakes
-   safety/form notes
-   quick cue
-   alternatives

Initial seed target: - approximately 150--300 high-quality exercises

The architecture must support thousands of exercises later.

------------------------------------------------------------------------

## P0.2 PPL Classification

Exercises must be discoverable through:

### Push

-   Chest
-   Shoulders
-   Triceps

### Pull

-   Back
-   Biceps
-   Rear delts
-   Traps
-   Forearms

### Legs

-   Quads
-   Hamstrings
-   Glutes
-   Calves

An exercise can have multiple relevant muscle tags while retaining one
primary classification.

------------------------------------------------------------------------

## P0.3 Muscle-Wise Browsing

Users must be able to select a muscle and view relevant exercises.

Minimum muscle taxonomy:

-   Chest
-   Lats
-   Upper Back
-   Traps
-   Front Delts
-   Side Delts
-   Rear Delts
-   Biceps
-   Triceps
-   Forearms
-   Abs/Core
-   Glutes
-   Quads
-   Hamstrings
-   Calves

------------------------------------------------------------------------

## P0.4 Exercise Search

Search should return relevant exercises from partial queries.

Examples:

``` text
bench
upper chest
dumbbell shoulder
cable triceps
hamstring
quad machine
```

Search must be: - fast - typo-tolerant where practical - mobile
friendly - debounced - filterable

------------------------------------------------------------------------

## P0.5 Exercise Filtering

Users can combine filters:

``` text
Muscle: Chest
Equipment: Dumbbell
Difficulty: Beginner
```

The results should update without unnecessary page reloads.

Provide: - active filter chips - clear all - result count - no-result
state

------------------------------------------------------------------------

## P0.6 Short 3D/Animated Demonstration

Every published exercise should support a short demonstration.

Requirements: - approximately 5--10 seconds - loopable - gym-friendly -
optimized for mobile - starts quickly - no long intro - minimal UI
obstruction

The animation should clearly show: - starting position - movement -
return position

Where available, support: - front view - side view - alternative view

The system must gracefully handle missing media.

------------------------------------------------------------------------

## P0.7 Target Muscle Visualization

Each exercise must visually communicate:

### Primary muscle

Strong highlight.

### Secondary muscles

Secondary highlight.

### Other anatomy

Neutral/subdued.

The UI must also provide text labels so color is not the only
communication method.

------------------------------------------------------------------------

## P0.8 Exercise Instructions

Every exercise needs:

### Setup

How to position the body/equipment.

### Execution

How to perform the movement.

### Breathing

When to inhale/exhale.

### Common mistakes

The most important mistakes to avoid.

### Quick cue

One short gym-friendly reminder.

Example:

``` text
Brace → Lower under control → Keep knees tracking toes → Drive up
```

Content should be concise enough to read in a gym.

------------------------------------------------------------------------

# 8. P0.9 Account System

Guests can: - browse - search - filter - view exercise pages

Account is required for: - saving workouts - custom schedules - workout
history - progress - cross-device synchronization - personal offline
data

Recommended registration: - Google - Apple - Email/password or
passwordless email

The user should not be forced to create an account just to explore
exercises.

------------------------------------------------------------------------

# 9. P0.10 Workout Builder

Authenticated users can create custom workouts.

### Create Workout

Required: - workout name - optional description - optional day/schedule

### Add Exercise

User selects:

``` text
+ Add Exercise
```

Then searches/filter exercises and adds one.

Each workout exercise supports: - order - sets - rep range - target
weight - rest duration - notes

------------------------------------------------------------------------

# 10. P0.11 Dynamic Workout Editing

This is a mandatory product requirement.

The user can modify a workout at any time.

### Add

``` text
Workout
  ↓
+ Add Exercise
  ↓
Search Exercise
  ↓
Add
```

### Delete

``` text
Workout
  ↓
Exercise menu
  ↓
Remove Exercise
  ↓
Confirm
```

### Reorder

Support: - drag and drop on desktop - touch-friendly reorder on mobile -
move up/down fallback for accessibility

### Replace

Provide a simple way to replace an exercise with another.

### Critical data rule

Removing an exercise from a workout does NOT delete:

-   the exercise from the global library
-   previous completed workout sessions
-   historical set records
-   progress data

It only removes that exercise from the selected workout template.

This is necessary so users can experiment with workout plans without
losing historical progress.

------------------------------------------------------------------------

# 11. P0.12 Workout Execution

The user can press:

**Start Workout**

The active workout should display one exercise at a time.

Show:

-   exercise name
-   compact animation
-   target muscle
-   target sets/reps
-   previous performance
-   current set
-   weight input
-   reps input
-   complete set
-   rest timer
-   next exercise

------------------------------------------------------------------------

# 12. P0.13 Set Tracking

For every set the user can record:

-   weight
-   reps
-   completion status
-   optional RPE/RIR
-   optional notes

Example:

``` text
Bench Press

Set 1
80 kg × 10       ✓

Set 2
80 kg × 10       ✓

Set 3
82.5 kg × 8      ✓

Set 4
82.5 kg × 8      ✓
```

Do not require unnecessary fields.

------------------------------------------------------------------------

# 13. P0.14 Previous Performance

Before each exercise, show the user's most recent completed performance.

Example:

``` text
LAST WORKOUT
12 Sep 2026

80 kg × 10
80 kg × 10
82.5 kg × 8
82.5 kg × 8
```

This should be available with minimal interaction.

------------------------------------------------------------------------

# 14. P0.15 Rest Timer

Each workout exercise can define a rest duration.

After completing a set: - start/show timer - pause - resume - +30
seconds - skip

Timer should remain functional while the user navigates within the
active workout.

------------------------------------------------------------------------

# 15. P0.16 Workout History

After completing a workout, store:

-   date
-   workout
-   duration
-   exercises
-   sets
-   reps
-   weights
-   notes

History must remain accurate even after the user later changes the
workout template.

------------------------------------------------------------------------

# 16. P1 Requirements

## P1.1 Progress Dashboard

Show:

### Overall

-   completed workouts
-   workout frequency
-   total volume
-   recent PRs

### Exercise

-   best weight
-   best reps
-   estimated 1RM
-   total volume
-   last performed
-   sessions completed

------------------------------------------------------------------------

## P1.2 Progress Charts

Minimum useful charts:

### Exercise strength

Weight or estimated 1RM over time.

### Volume

Weekly/monthly training volume.

### Frequency

Workouts completed per week/month.

Charts must be: - responsive - readable - touch-friendly - meaningful
with empty states

Do not show meaningless graphs when insufficient data exists.

------------------------------------------------------------------------

# 17. P1.3 Personal Records

Detect: - highest weight - best rep performance - estimated 1RM
improvement where meaningful

Show:

``` text
🏆 NEW PR

Bench Press
85 kg × 10

Previous
82.5 kg × 10
```

PR detection must be deterministic and testable.

------------------------------------------------------------------------

# 18. P1.4 Workout Templates

Provide starter templates such as:

-   3-Day Full Body
-   4-Day Upper/Lower
-   5-Day Routine
-   6-Day Push/Pull/Legs
-   Beginner Full Body

Templates must be editable.

The user should be able to add/delete/reorder exercises after selecting
a template.

------------------------------------------------------------------------

# 19. P1.5 PWA / Offline Mode

The application should support offline usage for personal workout
execution.

Offline users should be able to: - open cached application - open saved
workouts - see recently used exercise information - log sets - use rest
timer - finish workout - view locally stored recent history

When connection returns: - sync automatically - show sync status - retry
failed sync - avoid duplicate workout/set records

The system must use idempotent operations or equivalent safeguards.

------------------------------------------------------------------------

# 20. P1.6 Offline Sync UX

Display:

### Online

`✓ Online`

### Offline

`⚡ Offline — changes saved on device`

### Syncing

`↻ Syncing...`

### Synced

`✓ Synced`

### Failed

`! Sync failed — Retry`

Do not hide synchronization problems.

------------------------------------------------------------------------

# 21. P1.7 Admin Exercise Content

Provide an admin/content workflow for exercise data.

Admin can: - create exercise - edit exercise - archive exercise -
publish/unpublish - assign muscles - assign PPL - assign equipment -
assign difficulty - upload/attach media - edit instructions - edit
mistakes - edit alternatives

Content changes should not require redeploying the application.

------------------------------------------------------------------------

# 22. UX Requirements

## Mobile First

The primary use case is a phone inside a gym.

Requirements: - large controls - readable text - minimal typing - sticky
important actions - bottom navigation - compact exercise cards - fast
transitions - dark Gym Mode

## Desktop

Use additional space for: - filters - exercise information - progress
charts - workout builder

------------------------------------------------------------------------

# 23. Gym Mode

Provide a focused active-workout interface.

Example:

``` text
BENCH PRESS

[ 3D LOOP ]

Chest
Triceps • Front Delts

LAST TIME
82.5 kg × 8

TODAY

Set 1
[ Weight ] [ Reps ]

[ COMPLETE SET ]

REST
01:45

[ +30s ] [ SKIP ]

[ NEXT EXERCISE ]
```

The user should not have to navigate through multiple pages to log a
set.

------------------------------------------------------------------------

# 24. Home Dashboard

For an authenticated user:

``` text
Good evening

TODAY'S WORKOUT
Push
6 exercises
~50 min

[ START WORKOUT ]

Quick Exercises
Chest | Back | Legs | Shoulders

Recent

Bench Press
Squat
Lat Pulldown

PROGRESS

12 workouts this month
3 PRs
+8% volume
```

Numbers should only be displayed when backed by real data.

------------------------------------------------------------------------

# 25. Exercise Card

Exercise cards should show:

-   name
-   thumbnail/short media preview where practical
-   primary muscle
-   equipment
-   difficulty
-   PPL category

Avoid autoplaying many heavy animations in a scrolling catalog.

------------------------------------------------------------------------

# 26. Workout Builder UX

Recommended layout:

``` text
MY WORKOUT

Chest & Triceps

[ + Add Exercise ]

1. Bench Press
   4 × 8–10
   80 kg
   Rest 120s
   [ Edit ] [ Remove ]

2. Incline DB Press
   3 × 10
   30 kg
   [ Edit ] [ Remove ]

3. Cable Fly
   3 × 12
   [ Edit ] [ Remove ]

[ SAVE WORKOUT ]
[ START WORKOUT ]
```

Provide an unsaved-changes indicator where necessary.

------------------------------------------------------------------------

# 27. Data Integrity Rules

These are non-negotiable.

### Rule 1

Exercise library data is separate from user workout data.

### Rule 2

Deleting an exercise from a workout does not delete the exercise
globally.

### Rule 3

Completed workout history is a snapshot of what was actually performed.

### Rule 4

Editing a workout template must not rewrite past sessions.

### Rule 5

Offline set logs must not be lost.

### Rule 6

Sync must be idempotent.

### Rule 7

All user data is scoped to the authenticated user.

------------------------------------------------------------------------

# 28. Performance Requirements

Target: - fast first render - optimized mobile experience - lazy-loaded
animations - CDN media - compressed images/video/3D assets - minimal
JavaScript where practical - caching of stable exercise metadata

Exercise library pages must not download every animation at once.

------------------------------------------------------------------------

# 29. Accessibility Requirements

Target WCAG 2.2 AA.

Must include: - keyboard support - screen-reader labels - focus states -
sufficient contrast - reduced motion - color-independent muscle labels -
accessible dialogs - accessible drag/reorder alternatives - large touch
targets

------------------------------------------------------------------------

# 30. Security Requirements

Implement: - authentication - authorization - ownership checks -
server-side validation - secure session handling - rate limiting as
appropriate - protected admin routes - no client-exposed secrets

A malicious user must not be able to change another user's workout or
history by manipulating request parameters.

------------------------------------------------------------------------

# 31. Analytics Requirements

Track product usage events:

``` text
exercise_viewed
exercise_searched
filter_used
exercise_added_to_workout
exercise_removed_from_workout
workout_created
workout_updated
workout_started
set_completed
workout_completed
rest_timer_started
pr_achieved
offline_started
sync_completed
sync_failed
```

Do not collect unnecessary sensitive personal data.

------------------------------------------------------------------------

# 32. Success Metrics

## Acquisition

-   exercise pages viewed
-   search usage
-   organic landing traffic

## Activation

-   account creation
-   first workout created
-   first exercise added
-   first workout started

## Engagement

-   workouts started per active user
-   sets logged per session
-   exercises viewed
-   workouts completed

## Retention

-   weekly active users
-   returning workout users
-   7-day/30-day retention

## Product quality

-   workout completion rate
-   sync failure rate
-   crash/error rate
-   page performance

------------------------------------------------------------------------

# 33. Definition of Done

The P0/P1 release is production-ready only when:

### Exercise

-   exercise library works
-   search/filter works
-   PPL and muscle browsing work
-   animations load correctly
-   target muscles are visible
-   instructions/mistakes exist

### Accounts

-   authentication works
-   private data is protected

### Workout

-   workout can be created
-   exercise can be added
-   exercise can be deleted
-   exercise can be re-added
-   exercise can be reordered
-   workout can be edited
-   workout can be saved
-   workout can be started

### Tracking

-   sets can be logged
-   previous performance appears
-   rest timer works
-   completed workouts are stored
-   history is accurate

### Progress

-   volume is calculated
-   PRs are detected
-   progress charts work
-   history remains after workout-template edits

### Offline

-   saved workout opens offline
-   set logging works offline
-   local data persists
-   sync occurs after reconnection
-   duplicate records are prevented
-   sync failures are visible and retryable

### Production

-   responsive
-   accessible
-   tested
-   secure
-   optimized
-   no critical console/runtime errors
-   environment configuration documented
-   database migrations reproducible
-   deployment process documented

------------------------------------------------------------------------

# 34. Recommended Release Sequence

## Release 1 --- P0

1.  Foundation
2.  Exercise database
3.  Exercise catalog
4.  Search/filter
5.  Exercise detail
6.  Animation/muscle visualization
7.  Authentication
8.  Workout builder
9.  Add/delete/reorder/replace exercises
10. Active workout
11. Set logging
12. Rest timer
13. Previous performance
14. Workout history

## Release 2 --- P1

1.  Progress dashboard
2.  Progress charts
3.  PR system
4.  Workout templates
5.  PWA
6.  Offline workout execution
7.  Sync
8.  Admin/content management
9.  Performance hardening
10. Accessibility hardening
11. Analytics
12. Production QA

------------------------------------------------------------------------

# 35. Product Quality Bar

The finished application must feel like a real product, not a CRUD
dashboard.

It should be:

-   visually polished
-   fast
-   intuitive
-   mobile-first
-   gym-friendly
-   reliable offline
-   data-safe
-   easy to extend

The most important UX principle is:

> A user standing between sets should be able to find an exercise,
> understand the movement, log the set, and continue within seconds.


---

# 36. Competitive Positioning

## Problem with a Generic Approach

The fitness application market already contains mature products with:
- large exercise databases
- workout tracking
- custom routines
- progress charts
- rest timers
- exercise demonstrations

Therefore, the product must not compete primarily on the number of exercises or basic workout logging.

## Positioning

> **The fastest visual exercise companion for the gym.**

Product promise:

> **See it. Learn it. Lift it. Track it.**

## Core Differentiators

1. Short 3D/visual exercise demonstrations
2. Clear target-muscle visualization
3. Fast form guidance
4. Common mistake guidance
5. Exercise decision support
6. One-tap exercise substitution
7. Equipment-aware exercise discovery
8. Previous-performance visibility
9. Progressive-overload assistance
10. Offline-first gym workflow

---

# 37. "Why This Exercise?" Feature

## Objective

Help users understand why they might choose an exercise rather than merely teaching them how to perform it.

## Requirements

Every appropriate exercise should support:

### Best For
Example:

> Upper chest

### Why Use It?
2–4 concise points.

### When to Use It
Example:

> Push Day → Chest

### Good Alternative
Example:

> Incline Barbell Press

## UX

Place this section near the top of the exercise detail page after target muscles and quick cue.

Avoid long educational articles.

---

# 38. Exercise Substitution

## Objective

Solve a common real-gym problem:

> "The equipment I need is occupied or unavailable."

## Requirements

Each exercise should have alternatives based on:
- primary muscle
- secondary muscle
- movement pattern
- equipment
- difficulty

Example:

```text
Cable Fly

Can't use this equipment?

Pec Deck
Dumbbell Fly
Machine Chest Press

[ REPLACE IN WORKOUT ]
```

## Replace in Workout

If the user is viewing an exercise already present in a workout:

1. Tap `Replace in Workout`
2. Choose alternative
3. Confirm replacement
4. Preserve the exercise position/order
5. Preserve or intelligently map the prescription
6. Save the new workout state

Historical data for the original exercise remains untouched.

Provide Undo where practical.

---

# 39. Equipment Profile

## Objective

Make exercise discovery relevant to the user's actual gym.

## User Experience

Users can configure:

```text
MY EQUIPMENT

✓ Dumbbells
✓ Barbell
✓ Cable
✓ Smith Machine
✓ Machines
✓ Bench
✗ Resistance Bands
```

## Behavior

The application should:
- prioritize compatible exercises
- identify required equipment
- filter exercise search
- improve substitution recommendations
- support future workout-generation logic

Users can change equipment at any time.

Do not prevent users from manually viewing an exercise requiring unavailable equipment.

---

# 40. Quick Exercise Discovery

Add a prominent home entry point:

> **What are you training today?**

Quick options:
- Chest
- Back
- Legs
- Shoulders
- Arms
- Abs

Selecting a category should immediately expose relevant exercises.

The search field should support natural partial queries such as:
- `chest`
- `upper chest`
- `dumbbell shoulder`
- `cable triceps`
- `quad machine`

The experience should require minimal navigation.

---

# 41. Progressive Overload Assistant

## Objective

Turn historical tracking into actionable progress guidance.

The P1 system should provide simple, transparent suggestions based only on actual workout history.

Example:

```text
LAST WORKOUT
75 kg × 9

NEXT TARGET
75 kg × 10

1 rep away from progressing
```

Possible progression approaches may include:
- rep progression within a target range
- weight progression after reaching the upper rep target

The initial system must be deterministic and configurable.

### Requirements

- use actual user history
- never fabricate data
- show the basis for a suggestion
- allow user override
- never automatically change the user's workout without confirmation

Example:

```text
Target: 3 × 8–10

Last session:
10, 10, 10 @ 75 kg

Suggested:
77.5 kg × 8–10
```

This is a P1 foundation, not a full AI coach.

---

# 42. Enhanced Exercise Detail Page

Recommended final order:

```text
Exercise Name
      ↓
Short 3D Animation
      ↓
Target Muscle Visualization
      ↓
Primary / Secondary Muscles
      ↓
Quick Cue
      ↓
Why This Exercise?
      ↓
Setup
      ↓
Execution
      ↓
Breathing
      ↓
Common Mistakes
      ↓
Equipment
      ↓
Alternatives
      ↓
[ ADD TO WORKOUT ]
```

The top section must provide enough information for a gym user to understand the exercise in seconds.

---

# 43. Enhanced Workout Builder

The workout builder must support complete user control.

For every workout the user can:

### Add
Add any exercise from the library.

### Delete
Remove any exercise from the workout.

### Replace
Swap an exercise with an alternative.

### Reorder
Move exercises up/down or drag them.

### Edit
Change:
- sets
- reps
- weight
- rest
- notes

### Duplicate
Copy an existing workout into a new workout.

### Restore
Undo recent destructive changes where practical.

Example:

```text
PUSH DAY

1. Bench Press
   4 × 8–10
   [Edit] [Replace] [Remove]

2. Incline DB Press
   3 × 8–12
   [Edit] [Replace] [Remove]

3. Cable Fly
   3 × 12–15
   [Edit] [Replace] [Remove]

[ + ADD EXERCISE ]

[ SAVE ]
[ START WORKOUT ]
```

---

# 44. Gym Mode Enhancements

The active workout should prioritize:

1. Current exercise
2. Animation
3. Target muscle
4. Last performance
5. Current set
6. Complete set
7. Rest timer
8. Next exercise

Add:
- quick cue
- exercise substitution
- skip exercise
- edit workout

Do not force users to leave the active workout to make normal workout changes.

---

# 45. Product Retention Loop

The intended long-term loop is:

```text
Discover
   ↓
Understand
   ↓
Add
   ↓
Plan
   ↓
Train
   ↓
Log
   ↓
Compare
   ↓
Progress
   ↓
Return
```

The product should make the next workout easier because it remembers:
- previous weights
- previous reps
- workout structure
- exercise choices
- progress
- PRs
- equipment preferences

---

# 46. P1 Feature Priority Update

| Feature | Priority |
|---|---|
| Exercise library | P0 |
| PPL + muscle classification | P0 |
| Search/filter | P0 |
| 3D/animated demos | P0 |
| Muscle visualization | P0 |
| Form instructions | P0 |
| Common mistakes | P0 |
| Authentication | P0 |
| Workout builder | P0 |
| Add/delete/reorder exercises | P0 |
| Exercise replacement | P0 |
| Active workout | P0 |
| Set tracking | P0 |
| Previous performance | P0 |
| Rest timer | P0 |
| Workout history | P0 |
| Progress dashboard | P1 |
| Progress charts | P1 |
| PR tracking | P1 |
| Workout templates | P1 |
| PWA/offline | P1 |
| Offline synchronization | P1 |
| Admin/content management | P1 |
| Equipment profile | P1 |
| Exercise substitution | P1 |
| "Why this exercise?" | P1 |
| Quick exercise discovery | P1 |
| Progressive overload assistant | P1 |
| Advanced AI coach | P2 |
| Voice control | P2 |
| Social features | P2 |

---

# 47. Updated Success Metrics

In addition to the core metrics, measure whether the differentiators work.

## Exercise Experience

- time from search to exercise detail
- time from exercise detail to workout add
- exercise detail completion/engagement
- alternative/substitution usage
- quick-search usage

## Workout Experience

- time to log a set
- sets completed per active session
- workout completion rate
- workout editing frequency

## Progress

- returning users who view previous performance
- users achieving repeat/rep PRs
- progression suggestion acceptance rate

## Offline

- offline sessions started
- offline sets logged
- successful sync rate
- sync conflict/error rate

The product should optimize for repeated real-world gym usage rather than page views alone.

---

# 48. Updated Product Quality Bar

The application should feel meaningfully better than a generic workout tracker in the moments that matter.

A user standing in a gym should be able to:

> Search → See exactly what muscle is targeted → Watch the movement → Read the key cue → Add/replace the exercise → See what they lifted last time → Log the current set → Rest → Continue.

If this sequence is slow or confusing, the product is not ready regardless of how many features have been implemented.
