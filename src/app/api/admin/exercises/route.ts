import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, handleApiError } from "@/lib/api/guard";
import { adminExerciseSchema } from "@/lib/validation/adminExercise";
import { slugify } from "@/lib/utils/slug";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const status = searchParams.get("status");

    const exercises = await prisma.exercise.findMany({
      where: {
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
        ...(status ? { status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED" } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: { id: true, name: true, slug: true, status: true, primaryMuscle: true, updatedAt: true },
    });

    return NextResponse.json({ exercises });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = adminExerciseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { muscleIllustrationUrl, ...exerciseData } = parsed.data;

    let slug = slugify(parsed.data.name);
    const existing = await prisma.exercise.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now().toString(36)}`;

    const exercise = await prisma.exercise.create({
      data: {
        ...exerciseData,
        slug,
        ...(muscleIllustrationUrl && {
          media: { create: { kind: "MUSCLE_ILLUSTRATION", view: "FRONT", url: muscleIllustrationUrl, orderIndex: 0 } },
        }),
      },
    });
    return NextResponse.json({ exercise }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
