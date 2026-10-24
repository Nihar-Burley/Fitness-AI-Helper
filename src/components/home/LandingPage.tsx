import Link from "next/link";
import { ArrowRight, Dumbbell } from "lucide-react";

import { getLandingData } from "@/lib/home/landing";
import { Button } from "@/components/ui/button";
import { AppPreview } from "./landing/AppPreview";
import { PromiseSteps } from "./landing/PromiseSteps";
import { PlanCards } from "./landing/PlanCards";

/**
 * Signed-out landing page, Design A "Show the app": the product promise next to a preview of the
 * real Home screen, then See it / Learn it / Lift it / Track it with pieces of the real app, then
 * the ready-made plans. Signed-in users get HomeDashboard instead.
 */
export async function LandingPage() {
  const data = await getLandingData();

  return (
    <div className="flex flex-col gap-12 pb-2 sm:gap-14">
      {/* Phone only: the desktop top bar already carries the logo and sign-in. */}
      <div className="-mb-6 flex items-center justify-between md:hidden">
        <Link href="/" className="flex items-center gap-2.5 font-heading text-[15px] font-bold">
          <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
            <Dumbbell className="size-4" aria-hidden />
          </span>
          Gym Companion
        </Link>
        <Button asChild size="sm" variant="secondary">
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:pt-4" aria-labelledby="landing-title">
        <div className="flex flex-col gap-5">
          <p className="text-[13px] font-bold text-primary">
            <span className="sm:hidden tabular-nums">
              {data.exerciseCount} exercises · {data.plans.length} ready-made plans · works offline
            </span>
            <span className="hidden sm:inline">The fastest visual exercise companion for the gym</span>
          </p>
          <h1 id="landing-title" className="text-[40px] font-bold leading-[1.04] sm:text-[56px]">
            See it. Learn it.
            <br />
            Lift it. <span className="text-primary">Track it.</span>
          </h1>
          <p className="max-w-[46ch] text-[17px] text-muted-foreground sm:text-lg">
            <span className="tabular-nums">{data.exerciseCount}</span> exercises with form tips and muscle maps, most with
            start and peak pictures. Plan your week, log every set, and see what you lifted last time, even with no signal.
          </p>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/register">
                Create free account
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/exercises">Browse exercises</Link>
            </Button>
          </div>
          <p className="text-[13px] text-muted-foreground">
            Free. Browsing exercises works without an account.{" "}
            <Link href="/login" className="font-bold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        {data.preview && <AppPreview preview={data.preview} muscles={data.muscles.slice(0, 3)} />}
      </section>

      <PromiseSteps featured={data.featured} withPicturesCount={data.withPicturesCount} />

      <PlanCards plans={data.plans} />

      <footer className="flex flex-col items-start gap-4 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="font-heading font-bold text-foreground">
          Gym Companion
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/exercises" className="hover:text-foreground">Exercises</Link>
          <Link href="/workouts/templates" className="hover:text-foreground">Plans</Link>
          <Link href="/about" className="hover:text-foreground">About and credits</Link>
        </nav>
        <p>&copy; {new Date().getFullYear()} Fitness Gym Companion</p>
      </footer>
    </div>
  );
}
