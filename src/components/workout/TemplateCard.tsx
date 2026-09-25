"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, LayoutGrid } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TiltCard } from "@/components/ui/tilt-card";
import type { WorkoutTemplate } from "@/lib/workouts/templates";

export function TemplateCard({ template }: { template: WorkoutTemplate }) {
  const router = useRouter();
  const { status } = useSession();
  const [loading, setLoading] = useState(false);

  const handleUse = async () => {
    // Browsing this page needs no account, but applying a template creates real workouts under
    // a user - send a guest to sign in instead of firing the request and surfacing its 401 as a
    // generic failure toast (same pattern as AddToWorkoutDialog's guest handling).
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    setLoading(true);
    const response = await fetch(`/api/workouts/templates/${template.id}/apply`, { method: "POST" });
    setLoading(false);
    if (response.ok) {
      toast.success(`Added ${template.name} to your workouts`);
      router.push("/workouts");
    } else {
      toast.error("Could not apply this template");
    }
  };

  return (
    <TiltCard maxTilt={5}>
      <Card className="card-interactive flex-row items-start gap-4 p-4">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <LayoutGrid className="size-5" aria-hidden />
        </span>
        <CardContent className="flex-1 p-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-foreground">{template.name}</p>
            <Badge variant="secondary" className="shrink-0">
              {template.workouts.length} workout{template.workouts.length === 1 ? "" : "s"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{template.description}</p>
          <Button size="sm" className="mt-3" onClick={handleUse} disabled={loading}>
            {loading && <Loader2 className="animate-spin" />}
            {loading ? "Adding..." : "Use this template"}
          </Button>
        </CardContent>
      </Card>
    </TiltCard>
  );
}
