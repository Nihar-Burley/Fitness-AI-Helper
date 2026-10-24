"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dumbbell,
  Home,
  ClipboardList,
  TrendingUp,
  User,
  Plus,
  History,
  LayoutGrid,
  Loader2,
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { MUSCLE_LABELS } from "@/lib/exercises/taxonomy";
import type { ExerciseCardData } from "@/components/exercise/ExerciseCard";

const NAV_COMMANDS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Exercises", href: "/exercises", icon: Dumbbell },
  { label: "My Workouts", href: "/workouts", icon: ClipboardList },
  { label: "Workout Templates", href: "/workouts/templates", icon: LayoutGrid },
  { label: "History", href: "/history", icon: History },
  { label: "Progress", href: "/progress", icon: TrendingUp },
  { label: "Profile", href: "/profile", icon: User },
];

const OPEN_EVENT = "fgc:open-command-palette";

/** Opens the command palette from anywhere (search buttons in the shell and on Home). */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExerciseCardData[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const openHandler = () => setOpen(true);
    document.addEventListener("keydown", handler);
    window.addEventListener(OPEN_EVENT, openHandler);
    return () => {
      document.removeEventListener("keydown", handler);
      window.removeEventListener(OPEN_EVENT, openHandler);
    };
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const handle = setTimeout(() => {
      setLoading(true);
      const sp = new URLSearchParams({ q: query, pageSize: "6" });
      fetch(`/api/exercises?${sp.toString()}`)
        .then((r) => r.json())
        .then((data) => setResults(data.items ?? []))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(handle);
  }, [query, open]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery("");
      router.push(href);
    },
    [router]
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Quick actions" description="Search exercises or jump to a page">
      <CommandInput placeholder="Search exercises, or type a command..." value={query} onValueChange={setQuery} />
      <CommandList>
        {loading && (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Searching...
          </div>
        )}

        {!loading && query.trim().length >= 2 && (
          <CommandEmpty>No exercises found for &ldquo;{query}&rdquo;.</CommandEmpty>
        )}

        {results.length > 0 && (
          <CommandGroup heading="Exercises">
            {results.map((exercise) => (
              <CommandItem
                key={exercise.id}
                value={`exercise-${exercise.id}`}
                onSelect={() => go(`/exercises/${exercise.slug}`)}
              >
                <Dumbbell />
                <span>{exercise.name}</span>
                <CommandShortcut>{MUSCLE_LABELS[exercise.primaryMuscle]}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.length > 0 && <CommandSeparator />}

        <CommandGroup heading="Go to">
          {NAV_COMMANDS.map((cmd) => (
            <CommandItem key={cmd.href} value={`nav-${cmd.label}`} onSelect={() => go(cmd.href)}>
              <cmd.icon />
              <span>{cmd.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Actions">
          <CommandItem value="create-workout" onSelect={() => go("/workouts/new")}>
            <Plus />
            <span>Create a new workout</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
