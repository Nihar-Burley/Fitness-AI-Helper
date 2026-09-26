-- Thoracic Bridge was imported as a core exercise, but RepDB itself describes it as a mobility
-- hold (it opens the chest and extends the upper back) - move it to the new Mobility section.
UPDATE "exercises" SET "category" = 'MOBILITY', "movementPattern" = 'MOBILITY'
WHERE "slug" = 'thoracic-bridge';
