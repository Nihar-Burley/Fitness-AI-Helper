-- Records which preset program a workout came from, so user-built and template workouts can be
-- told apart in the list.
ALTER TABLE "workouts" ADD COLUMN "sourceTemplateId" TEXT;

-- Backfill: the apply route has always written "From template: <name>" into the description.
UPDATE "workouts" SET "sourceTemplateId" = CASE "description"
  WHEN 'From template: Beginner Full Body' THEN 'beginner-full-body'
  WHEN 'From template: 3-Day Full Body' THEN '3-day-full-body'
  WHEN 'From template: 4-Day Upper/Lower' THEN '4-day-upper-lower'
  WHEN 'From template: 5-Day Routine' THEN '5-day-routine'
  WHEN 'From template: 6-Day Push/Pull/Legs' THEN '6-day-ppl'
END
WHERE "description" LIKE 'From template: %';
