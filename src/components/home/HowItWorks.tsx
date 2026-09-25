import { Search, ClipboardList, Play, LineChart } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const STEPS = [
  {
    icon: Search,
    title: "Discover",
    description: "Search or browse by muscle, equipment, or PPL category - no need to know exact exercise names.",
  },
  {
    icon: ClipboardList,
    title: "Plan",
    description: "Build a workout in seconds, or start from a template and make it yours.",
  },
  {
    icon: Play,
    title: "Train",
    description: "Gym Mode keeps everything - weight, reps, rest timer - on one screen between sets.",
  },
  {
    icon: LineChart,
    title: "Progress",
    description: "Every session builds your history: volume, PRs, and strength trends over time.",
  },
];

export function HowItWorks() {
  return (
    <section className="mt-20">
      <Reveal className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-highlight">The loop</p>
        <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-foreground sm:text-4xl">
          Discover it. Plan it. Train it. Track it.
        </h2>
      </Reveal>

      <div className="relative mt-10 grid grid-cols-1 gap-8 sm:grid-cols-4 sm:gap-4">
        <div
          aria-hidden
          className="absolute top-6 left-0 right-0 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent sm:block"
        />
        {STEPS.map((step, i) => (
          <Reveal key={step.title} delay={i * 0.1} className="relative flex flex-col items-center text-center">
            <span className="relative z-10 flex size-12 items-center justify-center rounded-full border border-primary/30 bg-background text-primary shadow-sm">
              <step.icon className="size-5" aria-hidden />
            </span>
            <p className="mt-3 font-semibold text-foreground">
              {i + 1}. {step.title}
            </p>
            <p className="mt-1 max-w-[220px] text-sm text-muted-foreground">{step.description}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
