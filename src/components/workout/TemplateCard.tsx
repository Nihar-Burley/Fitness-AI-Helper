"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import type { WorkoutTemplate } from "@/lib/workouts/templates";

export function TemplateCard({ template }: { template: WorkoutTemplate }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleUse = async () => {
    setLoading(true);
    const response = await fetch(`/api/workouts/templates/${template.id}/apply`, { method: "POST" });
    setLoading(false);
    if (response.ok) router.push("/workouts");
  };

  return (
    <li className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
      <p className="font-semibold text-slate-900 dark:text-white">{template.name}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{template.description}</p>
      <p className="mt-1 text-xs text-slate-400">{template.workouts.length} workout{template.workouts.length === 1 ? "" : "s"}</p>
      <Button size="sm" className="mt-3" onClick={handleUse} disabled={loading}>
        {loading ? "Adding..." : "Use this template"}
      </Button>
    </li>
  );
}
