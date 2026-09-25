import { Eye, TrendingUp, ArrowLeftRight, WifiOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";

const FEATURES = [
  {
    icon: Eye,
    title: "See exactly what you're training",
    description:
      "Every exercise shows a clear target-muscle diagram - primary and secondary muscles, labeled, not just color-coded - plus concise setup, execution, and breathing cues.",
  },
  {
    icon: TrendingUp,
    title: "Never lose track of last time",
    description:
      "Your previous weight and reps show up before you log the current set, so you always know exactly what to beat - with deterministic PR detection and progression suggestions.",
  },
  {
    icon: ArrowLeftRight,
    title: "One-tap exercise substitution",
    description:
      "Equipment taken? Swap in an alternative with the same muscle target and movement pattern, in place, without losing your workout's structure or history.",
  },
  {
    icon: WifiOff,
    title: "Built for spotty gym Wi-Fi",
    description:
      "Log sets offline and they sync the moment you're back online - queued locally, never lost, with a clear sync status so you're never guessing.",
  },
];

export function FeatureHighlights() {
  return (
    <section className="mt-20">
      <Reveal className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-highlight">Why this app</p>
        <h2 className="mt-2 text-3xl font-black uppercase tracking-tight text-foreground sm:text-4xl">
          Built for the gym, not the couch
        </h2>
      </Reveal>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FEATURES.map((feature, i) => (
          <Reveal key={feature.title} delay={i * 0.08}>
            <Card className="card-interactive group h-full p-5">
              <CardContent className="flex flex-col gap-3 p-0">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                  <feature.icon className="size-5.5" aria-hidden />
                </span>
                <h3 className="font-semibold text-foreground">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
