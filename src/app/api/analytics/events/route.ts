import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { ANALYTICS_EVENTS } from "@/lib/analytics/events";

const schema = z.object({
  event: z.enum(ANALYTICS_EVENTS),
  properties: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Minimal, non-blocking product analytics sink. Logs structured events server-side;
 * ANALYTICS_WRITE_KEY (see .env.example) is where a real provider (Segment, PostHog, etc.)
 * would be wired in - intentionally not fabricated here since no provider is configured.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const session = await auth();
  console.log(
    JSON.stringify({
      type: "analytics_event",
      event: parsed.data.event,
      userId: session?.user?.id ?? null,
      properties: parsed.data.properties ?? {},
      timestamp: new Date().toISOString(),
    })
  );

  return NextResponse.json({ ok: true });
}
