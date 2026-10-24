import { NextResponse } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/api/guard";
import { getAlternatives } from "@/lib/workouts/builder";

const querySchema = z.object({ id: z.string().min(1).max(64) });

/** Up to three published swaps for an exercise (public catalog data, no account needed). */
export async function GET(request: Request) {
  try {
    const parsed = querySchema.safeParse({ id: new URL(request.url).searchParams.get("id") });
    if (!parsed.success) return NextResponse.json({ error: "Missing exercise id" }, { status: 400 });
    return NextResponse.json({ alternatives: await getAlternatives(parsed.data.id) });
  } catch (error) {
    return handleApiError(error);
  }
}
