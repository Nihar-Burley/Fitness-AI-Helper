import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new ApiError(401, "Sign in required");
  }
  return session.user.id;
}

export async function requireAdmin(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new ApiError(401, "Sign in required");
  if (!session.user.isAdmin) throw new ApiError(403, "Admin access required");
  return session.user.id;
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
