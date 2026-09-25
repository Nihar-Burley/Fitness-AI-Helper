-- CreateEnum
CREATE TYPE "ContentOrigin" AS ENUM ('CURATED', 'AI_DRAFTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Equipment" ADD VALUE 'KETTLEBELL';
ALTER TYPE "Equipment" ADD VALUE 'EZ_BAR';
ALTER TYPE "Equipment" ADD VALUE 'TRAP_BAR';
ALTER TYPE "Equipment" ADD VALUE 'SUSPENSION_TRAINER';

-- AlterTable
ALTER TABLE "exercises" ADD COLUMN     "contentOrigin" "ContentOrigin" NOT NULL DEFAULT 'CURATED',
ADD COLUMN     "source" TEXT,
ADD COLUMN     "sourceId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "exercises_source_sourceId_key" ON "exercises"("source", "sourceId");

