-- AlterTable
ALTER TABLE "exercise_media" ADD COLUMN     "secondaryUrl" TEXT,
ADD COLUMN     "source" TEXT,
ADD COLUMN     "sourceId" TEXT,
ADD COLUMN     "sourceVersion" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "exercise_media_exerciseId_source_key" ON "exercise_media"("exerciseId", "source");
