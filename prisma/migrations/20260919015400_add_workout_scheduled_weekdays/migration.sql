-- AlterTable
ALTER TABLE "workouts" ADD COLUMN     "scheduledWeekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
