import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";
import { createWorkoutSchema } from "@/lib/validation/workouts";

export async function GET() {
  try {
    const userId = await requireUserId();
    const workouts = await prisma.workout.findMany({
      where: { userId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      include: {
        exercises: {
          orderBy: { orderIndex: "asc" },
          include: { exercise: { select: { id: true, name: true, slug: true, primaryMuscle: true } } },
        },
        _count: { select: { sessions: true } },
      },
    });
    return NextResponse.json({ workouts });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const body = await request.json().catch(() => null);
    const parsed = createWorkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const workout = await prisma.workout.create({
      data: { userId, ...parsed.data },
    });

    return NextResponse.json({ workout }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
