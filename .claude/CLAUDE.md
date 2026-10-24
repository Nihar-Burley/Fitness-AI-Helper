# Claude Code Instructions

You are the lead developer for this project.

## Source of Truth

Before making changes:

1. Read `AGENT.md` completely.
2. Read `PRD.md` completely.
3. Inspect the existing repository and understand the current implementation.
4. Identify what is already implemented versus what is missing.
5. Follow the requirements in both files.

Do not create a mockup or fake implementation.

## Development Rules

- Implement real end-to-end functionality.
- Reuse existing code where appropriate.
- Do not unnecessarily rewrite working functionality.
- Use the existing technology stack unless there is a strong reason to change it.
- Keep TypeScript strict and production-ready.
- Do not hardcode data that belongs in the database.
- Do not create fake API responses for production functionality.
- Validate all user input.
- Enforce authentication and user ownership on private data.
- Add proper loading, empty, error, and success states.
- Keep the application responsive and mobile-first.
- Optimize the experience for phone usage inside a gym.
- Support dark mode and Gym Mode as specified in the PRD.
- Follow accessibility best practices.

## Critical Workout Rule

Users must be able to:

- Add exercises
- Delete exercises
- Re-add exercises
- Replace exercises
- Reorder exercises
- Edit sets/reps/weight/rest
- Save workout changes

Deleting an exercise from a workout must NEVER delete:

- the global exercise
- historical workout sessions
- historical set logs
- progress data

Workout templates and completed workout history must remain separate.

## Development Process

Work incrementally:

1. Inspect
2. Plan
3. Implement
4. Test
5. Fix
6. Continue

Do not stop after creating a plan.

After major changes, run:

- typecheck
- lint
- tests
- production build

Fix errors before moving forward.

## P0/P1

Implement all P0 and P1 requirements from `PRD.md`.

Do not move to P2 unless explicitly requested.

## External Dependencies

If an external service, API key, or production 3D asset is required:

- implement the integration architecture
- use environment variables
- document required configuration
- never hardcode secrets
- do not silently replace required functionality with fake data

## Final Verification

Before declaring the project complete:

- verify all P0/P1 requirements
- test critical user journeys
- verify authentication
- verify workout CRUD
- verify exercise add/delete/reorder/replace
- verify workout history
- verify progress
- verify offline logging
- verify synchronization
- verify responsive UI
- run typecheck, lint, tests, and build

At the end, provide a concise summary of:
- implemented features
- files/modules changed
- database changes
- tests
- remaining configuration
- known limitations

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
