import { NextResponse } from "next/server";
import type { Equipment } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseExerciseFilters } from "@/lib/exercises/search";
import { getExercises } from "@/lib/exercises/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filters = parseExerciseFilters(searchParams);

  let ownedEquipment: Equipment[] | undefined;
  if (filters.equipmentOwnedOnly) {
    const session = await auth();
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { availableEquipment: true },
      });
      ownedEquipment = user?.availableEquipment;
    }
  }

  const result = await getExercises(filters, ownedEquipment);
  return NextResponse.json(result);
}
