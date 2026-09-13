"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LayoutGrid } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { WorkoutTemplate } from "@/lib/workouts/templates";

export function TemplateCard({ template }: { template: WorkoutTemplate }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleUse = async () => {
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
    <Card className="flex-row items-start gap-4 p-4 transition-shadow hover:shadow-md">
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
  );
}
