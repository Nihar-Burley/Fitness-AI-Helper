import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUserId, handleApiError, ApiError } from "@/lib/api/guard";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await requireUserId();
    const { id } = await params;

    const personalRecord = await prisma.personalRecord.findUnique({ where: { id } });
    if (!personalRecord || personalRecord.userId !== userId) {
      throw new ApiError(404, "Personal record not found");
    }

    if (!personalRecord.seenAt) {
      await prisma.personalRecord.update({ where: { id }, data: { seenAt: new Date() } });
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
