import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, handleApiError, ApiError } from "@/lib/api/guard";
import { adminExerciseSchema } from "@/lib/validation/adminExercise";

const COACHING_FIELDS = [
  "breathing",
  "commonMistakes",
  "safetyNotes",
  "bestFor",
  "whyUseIt",
  "programmingContext",
] as const;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const exercise = await prisma.exercise.findUnique({
      where: { id },
      include: { media: { where: { kind: "MUSCLE_ILLUSTRATION" }, take: 1 } },
    });
    if (!exercise) throw new ApiError(404, "Exercise not found");
    return NextResponse.json({ exercise });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = adminExerciseSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { muscleIllustrationUrl, ...exerciseData } = parsed.data;

    // An admin saving any coaching text counts as reviewing it, so AI-drafted imports graduate
    // to CURATED the first time someone edits them in the admin UI.
    const touchesCoaching = COACHING_FIELDS.some((field) => exerciseData[field] !== undefined);

    const exercise = await prisma.exercise.update({
      where: { id },
      data: { ...exerciseData, ...(touchesCoaching ? { contentOrigin: "CURATED" as const } : {}) },
    });

    if (muscleIllustrationUrl !== undefined) {
      const existing = await prisma.exerciseMedia.findFirst({
        where: { exerciseId: id, kind: "MUSCLE_ILLUSTRATION" },
      });

      if (muscleIllustrationUrl === "") {
        if (existing) await prisma.exerciseMedia.delete({ where: { id: existing.id } });
      } else if (existing) {
        await prisma.exerciseMedia.update({ where: { id: existing.id }, data: { url: muscleIllustrationUrl } });
      } else {
        await prisma.exerciseMedia.create({
          data: { exerciseId: id, kind: "MUSCLE_ILLUSTRATION", view: "FRONT", url: muscleIllustrationUrl, orderIndex: 0 },
        });
      }
    }

    return NextResponse.json({ exercise });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    // Archive rather than hard-delete: workout templates and historical sessions
    // reference exercises and must never be broken by content management actions.
    const exercise = await prisma.exercise.update({ where: { id }, data: { status: "ARCHIVED" } });
    return NextResponse.json({ exercise });
  } catch (error) {
    return handleApiError(error);
  }
}
