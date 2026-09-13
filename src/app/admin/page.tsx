import Link from "next/link";
import { Dumbbell, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminHomePage() {
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Admin</h1>
      <div className="flex flex-col gap-3">
        <Card className="flex-row items-center gap-4 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Dumbbell className="size-5" aria-hidden />
          </span>
          <CardContent className="flex-1 p-0">
            <p className="font-semibold text-foreground">Exercise Content</p>
            <p className="text-sm text-muted-foreground">
              Create, edit, publish, and archive exercises without a deployment.
            </p>
            <Button asChild size="sm" className="mt-3">
              <Link href="/admin/exercises">
                Manage exercises
                <ChevronRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
