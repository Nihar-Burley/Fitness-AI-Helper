# AGENT.md

# Fitness Platform --- Development Agent Instructions

## 1. Project Mission

Build a production-ready, mobile-first fitness web application that
works as a fast gym companion.

The application must allow users to:

1.  Discover exercises by Push/Pull/Legs, muscle, equipment, difficulty,
    and movement pattern.
2.  Search and filter exercises quickly.
3.  View a short looping 3D/animated exercise demonstration.
4.  See primary and secondary muscles highlighted visually.
5.  Read concise setup, execution, breathing, form, and common-mistake
    instructions.
6.  Create an account to save custom workout schedules.
7.  Create, edit, reorder, add, and delete exercises from any workout at
    any time.
8.  Start a workout and log sets, reps, weight, and completion.
9.  View previous performance when repeating an exercise.
10. Track workout history, volume, PRs, and strength progression.
11. Use core workout functionality offline and synchronize data when
    connectivity returns.
12. Use the application comfortably on a phone while standing in a gym.

The P0 and P1 scope is mandatory. Do not implement P2 social/AI/voice
features unless explicitly requested later.

------------------------------------------------------------------------

## 2. Product Principles

### Gym-first

Every important action must be fast on a phone. Minimize typing,
scrolling, and navigation during a workout.

### Content-first

Exercise information must be structured and consistent. Do not create
exercise pages with arbitrary fields.

### Progress-first

Workout logging must preserve historical records. Editing today's
workout must never silently modify historical completed workouts.

### Offline-first for workout execution

A user should be able to open saved workouts, view required cached
exercise information, log sets, use the rest timer, and finish a workout
without network access.

### Accessible

Use semantic HTML, keyboard navigation, readable contrast, visible focus
states, touch-friendly controls, and accessible labels.

### Performance

The application must remain fast on average mobile devices. Do not load
every animation or large media asset on the initial page.

------------------------------------------------------------------------

## 3. Recommended Technology Baseline

Use the project's existing stack if one already exists. If starting from
scratch, prefer:

-   Next.js with TypeScript
-   React
-   Tailwind CSS
-   PostgreSQL
-   Prisma or an equivalent type-safe ORM
-   Auth provider such as Supabase Auth or Clerk
-   Object storage/CDN for exercise media
-   PWA service worker
-   IndexedDB for offline workout/session data
-   A charting library for progress visualization
-   Automated tests with unit, integration, and end-to-end coverage

Do not introduce unnecessary libraries.

------------------------------------------------------------------------

## 4. Architecture

Separate the application into these domains:

-   Authentication
-   Exercise Catalog
-   Exercise Media
-   Workout Templates
-   Workout Builder
-   Active Workout
-   Workout History
-   Progress/Analytics
-   Offline Sync
-   User Profile/Preferences
-   Admin/Content Management

Recommended high-level structure:

``` text
Web/PWA
  |
  +-- Auth
  |
  +-- Exercise API
  |
  +-- Workout API
  |
  +-- Progress API
  |
  +-- Sync API
  |
  +-- PostgreSQL
  |
  +-- Object Storage/CDN
```

Keep business logic out of UI components where practical.

------------------------------------------------------------------------

## 5. Core Data Model

The implementation should support at minimum:

### User

-   id
-   name
-   email
-   avatar
-   createdAt
-   updatedAt

### Exercise

-   id
-   name
-   slug
-   description
-   primaryMuscle
-   secondaryMuscles\[\]
-   muscleGroup
-   splitCategory: PUSH \| PULL \| LEGS \| OTHER
-   movementPattern
-   equipment\[\]
-   difficulty
-   instructions
-   setupSteps\[\]
-   executionSteps\[\]
-   breathing
-   commonMistakes\[\]
-   safetyNotes\[\]
-   quickCue
-   animation/media references
-   alternatives\[\]
-   status: DRAFT \| PUBLISHED \| ARCHIVED
-   createdAt
-   updatedAt

### Workout

-   id
-   userId
-   name
-   description
-   schedule/day metadata
-   createdAt
-   updatedAt
-   archivedAt

### WorkoutExercise

-   id
-   workoutId
-   exerciseId
-   orderIndex
-   targetSets
-   targetRepMin
-   targetRepMax
-   targetWeight
-   restSeconds
-   notes
-   createdAt
-   updatedAt

The user MUST be able to add or remove WorkoutExercise records whenever
they want.

Deleting an exercise from a workout means removing it from that workout
template; it must NOT delete the global exercise from the exercise
library.

### WorkoutSession

-   id
-   userId
-   workoutId
-   startedAt
-   completedAt
-   status: IN_PROGRESS \| COMPLETED \| ABANDONED
-   durationSeconds
-   notes

### SetLog

-   id
-   workoutSessionId
-   workoutExerciseId or exerciseId
-   setNumber
-   weight
-   reps
-   rir/rpe if supported
-   completedAt
-   notes

Historical SetLog records must remain immutable after completion except
through an explicit history-edit action.

### PersonalRecord

Track exercise-specific PRs with enough information to identify: -
exercise - weight - reps - estimated 1RM where applicable - achievedAt

------------------------------------------------------------------------

## 6. Exercise Catalog Requirements

The exercise catalog must support:

### Categories

-   Push
-   Pull
-   Legs
-   Muscle-wise

### Muscle groups

At minimum: - Chest - Back - Lats - Upper Back - Traps - Front Delts -
Side Delts - Rear Delts - Biceps - Triceps - Forearms - Abs/Core -
Glutes - Quads - Hamstrings - Calves

### Equipment

At minimum: - Barbell - Dumbbell - Cable - Machine - Smith Machine -
Bodyweight - Resistance Band - Bench - Other

### Movement patterns

Support: - Horizontal Push - Vertical Push - Horizontal Pull - Vertical
Pull - Squat - Hip Hinge - Carry - Isolation - Core

The taxonomy must be data-driven rather than hardcoded into individual
UI screens.

------------------------------------------------------------------------

## 7. Search and Filtering

Search must support: - Exercise name - Muscle - Equipment - Category -
Movement pattern

Implement: - debounced search - URL/query-state filters where
practical - clear-all filters - mobile filter drawer - desktop filter
sidebar - result count - empty state - loading state - error state

Search examples: - `upper chest` - `dumbbell shoulder` -
`triceps cable` - `quad beginner`

Do not require users to know exact exercise names.

------------------------------------------------------------------------

## 8. Exercise Detail UX

Every exercise page must contain:

1.  Exercise name
2.  Short looping animation
3.  Primary muscle visualization
4.  Secondary muscle visualization
5.  Equipment
6.  Difficulty
7.  PPL category
8.  Muscle category
9.  Quick cue
10. Setup/position instructions
11. Execution instructions
12. Breathing
13. Common mistakes
14. Safety/form notes
15. Alternatives
16. Add to Workout CTA

The animation should be short, ideally approximately 5--10 seconds,
loopable, and optimized for mobile.

Provide appropriate viewing options such as front/side when media
exists.

Do not force users to watch a long video before accessing instructions.

------------------------------------------------------------------------

## 9. Muscle Visualization

Use a consistent anatomy visual language.

-   Primary target: strongest highlight
-   Secondary targets: visually distinct secondary highlight
-   Non-target anatomy: subdued
-   Provide a legend
-   Do not rely only on color; include labels/text for accessibility

If a true anatomical 3D asset is unavailable, implement the media
contract so assets can be replaced later without changing the exercise
domain model.

------------------------------------------------------------------------

## 10. Workout Builder

This is a P0 feature.

Users must be able to:

-   Create workout
-   Rename workout
-   Delete/archive workout
-   Add exercise
-   Delete exercise
-   Re-add a deleted exercise
-   Reorder exercises
-   Edit sets
-   Edit rep range
-   Edit target weight
-   Edit rest time
-   Add notes
-   Save changes
-   Duplicate a workout
-   Start workout

### Critical rule: dynamic editing

At ANY point before or after saving a workout template, the user must be
able to:

-   Add any exercise from the exercise library
-   Delete any exercise from the workout
-   Change exercise order
-   Change prescription
-   Replace an exercise with another exercise

A confirmation should be used for destructive deletion where accidental
taps are likely.

Deleting an exercise from a workout must never delete: - the global
exercise - previous workout sessions - historical set logs

When an exercise is removed from a workout, existing historical data
remains available through Progress/History.

------------------------------------------------------------------------

## 11. Active Workout

Provide a dedicated gym mode.

For each exercise show:

-   Exercise name
-   Compact animation
-   Target muscle
-   Target sets/reps
-   Previous performance
-   Current set number
-   Weight input
-   Rep input
-   Complete set button
-   Rest timer
-   Next exercise
-   Skip exercise
-   Edit workout option

The active workout UI should minimize navigation.

### Previous performance

Example:

``` text
Last time
80 kg × 10
80 kg × 10
82.5 kg × 8
82.5 kg × 8
```

Show this before the user logs the current set.

### Rest timer

After completing a set: - automatically offer/start the configured rest
timer - pause/resume - add 30 seconds - skip - preserve timer when
navigating within the workout

------------------------------------------------------------------------

## 12. Workout History

Users can see: - date - workout name - duration - exercises -
sets/reps/weight - total volume

Completed sessions must be retained even if the user later edits the
workout template.

Do not derive historical workout records from the current workout
definition alone.

------------------------------------------------------------------------

## 13. Progress

P1 progress features must include:

### Exercise progress

-   Best weight
-   Best reps
-   Estimated 1RM where meaningful
-   Total volume
-   Number of sessions
-   Last performed date

### Workout progress

-   Workout frequency
-   Completed workouts
-   Weekly/monthly volume
-   Duration trends

### PRs

Detect and display new personal records.

Use charts only where they communicate useful trends.

Every chart needs: - loading state - empty state - meaningful labels -
mobile-friendly layout

------------------------------------------------------------------------

## 14. Offline/PWA

Offline support is P1 and important.

Cache: - app shell - user's saved workouts - recently used/saved
exercise content - necessary exercise thumbnails/animations where
feasible - active workout state

Store offline writes locally.

Each offline mutation needs: - client-generated operation/id -
timestamp - entity identifier - operation type - payload - sync status

When online: 1. authenticate 2. send queued operations 3. handle server
acknowledgement 4. remove acknowledged operations 5. resolve conflicts
6. update local state

Never lose a completed set because connectivity changed.

Display clear states: - Online - Offline - Syncing - Synced - Sync
failed

Do not promise that every large 3D asset is always available offline.
Let users explicitly cache needed content where necessary.

------------------------------------------------------------------------

## 15. Authentication

Guest users: - browse - search - view exercises - use filters

Authenticated users: - create/save workouts - track sessions - save
history - track progress - sync across devices - use personal offline
data

Use Google/Apple/email or the selected auth provider.

Do not force sign-up before users can explore the exercise library.

------------------------------------------------------------------------

## 16. Responsive UX

Design mobile-first.

Gym UI requirements: - large tap targets - high readability - minimal
keyboard use - bottom navigation - sticky action buttons where useful -
dark Gym Mode - no tiny controls - no hover-only interactions

Support: - mobile - tablet - desktop

Desktop can expose more filters and side-by-side content, but mobile
remains the primary experience.

------------------------------------------------------------------------

## 17. Accessibility

Target WCAG 2.2 AA where practical.

Requirements: - semantic HTML - keyboard navigation - visible focus -
accessible labels - sufficient contrast - reduced-motion support - text
alternatives for visual muscle information - don't communicate meaning
using color alone - accessible modal/drawer behavior

------------------------------------------------------------------------

## 18. Performance

Targets: - fast initial page load - lazy-load exercise media -
responsive images - CDN-backed static media - code splitting -
virtualize very large lists if required - avoid loading all exercise
animations on catalog pages - cache frequently used catalog data

Do not autoplay heavy media for hundreds of cards simultaneously.

------------------------------------------------------------------------

## 19. Error and Empty States

Every major screen needs: - loading - empty - error - retry

Examples: - no exercise results - no workouts - no workout history - no
progress yet - offline and unsynced - media unavailable

Never show a blank screen.

------------------------------------------------------------------------

## 20. Security

Implement: - authenticated API authorization - user ownership checks -
server-side validation - rate limiting where appropriate - secure
session handling - input sanitization - no exposure of secrets in
frontend code - environment variables for credentials

A user must never be able to read or modify another user's workouts,
sessions, or progress.

------------------------------------------------------------------------

## 21. Testing

Minimum automated coverage:

### Unit

-   filters
-   exercise classification
-   volume calculation
-   PR detection
-   workout mutations
-   progression calculations
-   sync conflict logic

### Integration

-   authentication
-   workout CRUD
-   exercise add/delete/reorder
-   set logging
-   history persistence
-   progress aggregation

### E2E

At minimum: 1. Guest searches exercise. 2. Guest opens exercise detail.
3. User signs up. 4. User creates workout. 5. User adds exercises. 6.
User deletes an exercise. 7. User re-adds an exercise. 8. User reorders
exercises. 9. User starts workout. 10. User logs multiple sets. 11. Rest
timer works. 12. Completed workout appears in history. 13. Progress
updates. 14. App can continue logging while offline. 15. Offline data
synchronizes after reconnection.

------------------------------------------------------------------------

## 22. Content Quality Rules

Exercise content must be consistent.

Do not invent anatomy claims casually.

For every exercise: - identify primary and secondary muscles
consistently - use concise gym-friendly language - distinguish form cues
from medical advice - avoid diagnosis or injury treatment claims -
include a safety note where appropriate

The content model must support editorial review and publish/unpublish
status.

------------------------------------------------------------------------

## 23. Admin / Content Operations

P1 should include the foundation for an admin/content interface.

Admin should be able to: - create/edit exercises - assign categories -
assign muscles - manage equipment - edit instructions - manage
mistakes - attach animation/media - publish/unpublish - archive

Do not require code changes to update ordinary exercise metadata.

------------------------------------------------------------------------

## 24. Analytics

Capture product events without collecting unnecessary sensitive
information.

Useful events: - exercise_viewed - exercise_searched - filter_used -
workout_created - exercise_added - exercise_removed - workout_started -
set_completed - workout_completed - rest_timer_started - pr_achieved -
offline_session_started - sync_completed - sync_failed

Analytics must not become a blocker for core functionality.

------------------------------------------------------------------------

## 25. Definition of Done

A feature is not complete until:

-   UI works on mobile and desktop
-   loading/error/empty states exist
-   API validation exists
-   authorization is enforced
-   tests exist
-   offline behavior is defined where relevant
-   accessibility is considered
-   no console errors remain
-   no TypeScript errors remain
-   database migrations are included
-   environment variables are documented
-   README/setup instructions are updated

------------------------------------------------------------------------

## 26. Implementation Order

Build in this order:

1.  Project foundation
2.  Database/schema
3.  Authentication
4.  Exercise taxonomy and seed data
5.  Exercise catalog/search/filter
6.  Exercise detail + media/muscle visualization
7.  Workout CRUD
8.  Workout builder with dynamic add/delete/reorder
9.  Active workout
10. Set logging + rest timer
11. Workout history
12. Progress + PRs
13. PWA/offline storage
14. Offline synchronization
15. Admin/content foundation
16. Accessibility/performance hardening
17. Automated testing
18. Production deployment configuration

Do not implement a visually impressive frontend with fake persistence.
Core data flows must be real end-to-end.


---

# 27. Competitive Differentiation and Product Positioning

The product must NOT be implemented as a generic JEFIT/Hevy-style workout tracker.

Position the product as:

> **The fastest visual exercise companion for the gym.**

Core product promise:

> **See it. Learn it. Lift it. Track it.**

The primary differentiator is the combination of:
- short visual/3D exercise demonstrations
- target-muscle visualization
- concise form guidance
- common mistakes
- instant exercise-to-workout flow
- previous performance
- fast set logging
- exercise substitution
- equipment-aware decisions
- offline gym usability

Do not treat the size of the exercise database as the primary competitive moat.

---

# 28. "Why This Exercise?" Content

Every exercise should support a concise "Why this exercise?" section.

It should explain:
- what the exercise is best for
- why someone might choose it
- what makes it useful
- relevant programming context
- suitable alternatives

Example:

```text
WHY THIS EXERCISE?

Best for:
Upper chest

Why use it?
• Large chest range of motion
• Independent arm movement
• Useful alternative to barbell pressing

When to use it:
Push Day → Chest

Good alternative:
Incline Barbell Press
```

Keep this concise and evidence-aware. Do not make unsupported medical or physiological claims.

---

# 29. Exercise Substitution System

Exercise alternatives must be actionable, not merely informational.

Every exercise should support:
- similar muscle target
- similar movement pattern
- equipment alternatives
- difficulty alternatives

If an exercise cannot be performed, provide:

```text
Can't use this equipment?

Similar exercises:
1. Alternative A
2. Alternative B
3. Alternative C

[ REPLACE IN WORKOUT ]
```

When the user chooses **Replace in Workout**:
- remove the selected exercise from the workout template
- insert the replacement at the same position
- preserve the replacement's default prescription unless the user changes it
- never delete historical records for the original exercise

The user must be able to undo/reverse the replacement.

---

# 30. Equipment-Aware Exercise System

Users should be able to define available equipment.

Example:

```text
MY EQUIPMENT

✓ Dumbbells
✓ Barbells
✓ Cable
✓ Smith Machine
✓ Machines
✗ Resistance Bands
```

Exercise recommendations and substitutions should respect this configuration.

The data model should support equipment compatibility rather than hardcoding recommendations in the UI.

This capability must also work with workout building:
- show compatible exercises first
- allow users to browse all exercises
- identify unavailable equipment clearly

Future AI recommendations may use this same equipment profile, but AI generation is out of P0/P1 scope.

---

# 31. Progressive Overload Assistant Foundation

P1 should prepare the data and UX for progression recommendations.

Using actual historical data, the application may display a simple deterministic suggestion such as:

```text
LAST WORKOUT
75 kg × 9

NEXT TARGET
75 kg × 10

You're one rep away from progressing.
```

Requirements:
- suggestions must be based on actual logged history
- do not invent previous performance
- make recommendations transparent
- allow the user to ignore/edit the suggested target
- never automatically increase weight without user confirmation

A future intelligent coaching system can build on this foundation.

---

# 32. "Quick Exercise" Discovery

Home and Exercise pages should support a fast path:

```text
WHAT ARE YOU TRAINING TODAY?

[ Search exercises... ]

Chest
Back
Legs
Shoulders
Arms
Abs
```

A user searching `chest` should quickly reach relevant muscle groups and exercises.

Optimize this flow for users who are already inside a gym and do not want to browse complicated menus.

---

# 33. Gym-First Interaction Rules

Every gym-critical action should require as few interactions as reasonably possible.

Prioritize:
1. Search
2. Open exercise
3. See animation
4. See target muscle
5. Read quick cue
6. Add to workout
7. Start workout
8. Log set
9. Start rest
10. Continue

Avoid:
- unnecessary confirmation dialogs
- long articles
- oversized navigation
- excessive animations
- forced account creation before exploration
- long forms during active workouts

---

# 34. Exercise Decision Experience

Exercise pages should help the user decide not only "how to do it" but also "whether to use it."

Recommended content order:

1. Exercise + animation
2. Target muscles
3. Quick cue
4. Why this exercise?
5. Setup
6. Execution
7. Common mistakes
8. Alternatives/substitutions
9. Equipment
10. Add to Workout

The user should understand the exercise within seconds.

---

# 35. Data Model Extensions

Extend the exercise model to support:

- whyThisExercise
- bestFor
- programmingContext
- compatibleEquipment[]
- substituteExerciseIds[]
- movementPattern
- progressionGuidance
- quickCue

Extend user preferences with:

- availableEquipment[]

Support workout-exercise replacement while preserving historical records.

---

# 36. Product Rules for Historical Data

If a user:
- deletes an exercise from a workout
- replaces an exercise
- changes sets/reps
- changes order
- changes rest time

none of these actions may modify completed historical sessions.

History represents what actually happened.

The workout template represents what the user plans to do now.

These are separate concepts.

---

# 37. Future-Proofing

Architect the exercise, workout, equipment, progression, and history domains so future capabilities can be added without rewriting the core:

- AI workout generation
- personalized progression
- voice control
- wearable integration
- nutrition
- social/community

Do not implement these features in P0/P1.

---

# 38. Competitive Quality Standard

Before declaring a feature complete, ask:

> Does this make the gym experience faster, clearer, or more useful than a generic workout tracker?

If not, simplify it or deprioritize it.

The application should compete on **experience and workflow**, not merely feature count.
