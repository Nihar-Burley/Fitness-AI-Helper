import { NextResponse } from "next/server";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";
import { getBuilderData } from "@/lib/workouts/builder";

/** Fresh builder data (pictures, last time) after the client adds or swaps an exercise. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const workout = await getBuilderData(userId, id);
    if (!workout) throw new ApiError(404, "Workout not found");
    return NextResponse.json({ workout });
  } catch (error) {
    return handleApiError(error);
  }
}
