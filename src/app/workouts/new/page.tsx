"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewWorkoutPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dayLabel, setDayLabel] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const response = await fetch("/api/workouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: description || undefined,
        dayLabel: dayLabel || undefined,
      }),
    });

    setLoading(false);
    if (!response.ok) {
      toast.error("Could not create workout. Please try again.");
      return;
    }
    const { workout } = await response.json();
    router.push(`/workouts/${workout.id}`);
  };

  return (
    <div className="mx-auto max-w-md py-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">New Workout</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="name">Workout name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Push Day"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dayLabel">Day label (optional)</Label>
              <Input
                id="dayLabel"
                value={dayLabel}
                onChange={(e) => setDayLabel(e.target.value)}
                placeholder="e.g. Day 1"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <Button type="submit" disabled={loading || !name.trim()}>
              {loading && <Loader2 className="animate-spin" />}
              {loading ? "Creating..." : "Create workout"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
