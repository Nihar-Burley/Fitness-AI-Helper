import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, handleApiError, ApiError } from "@/lib/api/guard";
import { adminExerciseSchema } from "@/lib/validation/adminExercise";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const exercise = await prisma.exercise.findUnique({ where: { id } });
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

    const exercise = await prisma.exercise.update({ where: { id }, data: parsed.data });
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
