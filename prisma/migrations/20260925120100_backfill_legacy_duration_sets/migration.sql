-- Before tracking types existed, timed holds (planks, dead hangs, wall sits) could only be logged
-- as weight x reps, and the starter templates prescribed them as "30-45 reps" meaning seconds.
-- Move those legacy "reps" into durationSeconds for every exercise now classified as DURATION, so
-- history, PRs, and progress read them correctly. Sets already carrying durationSeconds are untouched.
UPDATE "set_logs" AS s
SET "durationSeconds" = s."reps", "reps" = 0
FROM "session_exercises" AS se
JOIN "exercises" AS e ON e."id" = se."exerciseId"
WHERE s."sessionExerciseId" = se."id"
  AND e."trackingType" = 'DURATION'
  AND s."durationSeconds" IS NULL
  AND s."reps" > 0;

UPDATE "personal_records" AS pr
SET "durationSeconds" = pr."reps", "reps" = 0, "estimated1RM" = 0
FROM "exercises" AS e
WHERE pr."exerciseId" = e."id"
  AND e."trackingType" = 'DURATION'
  AND pr."durationSeconds" IS NULL
  AND pr."reps" > 0;
