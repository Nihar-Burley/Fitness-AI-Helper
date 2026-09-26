import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ActiveSessionSummary } from "@/lib/workouts/unfinishedSessions";

/**
 * Shown on Progress and History while a session is still open: its sets only count once the
 * workout is finished, so without this a just-trained workout looks like it went missing.
 */
export function UnfinishedWorkoutCard({ session }: { session: ActiveSessionSummary }) {
  return (
    <Card className="mb-5 flex flex-row items-center gap-3 border-warning/40 bg-warning/5 p-4" role="status">
      <PlayCircle className="size-6 shrink-0 text-warning" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">Unfinished: {session.workoutName}</p>
        <p className="text-sm text-muted-foreground">
          {session.setCount > 0
            ? `${session.setCount} set${session.setCount === 1 ? "" : "s"} logged - finish it to add them to your progress.`
            : "No sets logged yet."}{" "}
          Started {formatDistanceToNow(session.startedAt, { addSuffix: true })}.
        </p>
      </div>
      <Button asChild size="sm" className="shrink-0">
        <Link href={`/workout/session/${session.id}`}>Resume</Link>
      </Button>
    </Card>
  );
}
