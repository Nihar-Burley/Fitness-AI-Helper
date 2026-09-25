import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError } from "@/lib/api/guard";

// Cascades onto every owned row (accounts, sessions, workouts, workout sessions,
// session exercises, set logs, personal records) per the schema's onDelete: Cascade
// chain - no manual cleanup needed here.
export async function DELETE() {
  try {
    const userId = await requireUserId();
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ message: "Account deleted" });
  } catch (error) {
    return handleApiError(error);
  }
}
