import Link from "next/link";
import { Dumbbell } from "lucide-react";

const LINKS = [
  { href: "/exercises", label: "Exercises" },
  { href: "/workouts/templates", label: "Workout Templates" },
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Create account" },
  { href: "/about", label: "About & Credits" },
];

export function LandingFooter() {
  return (
    <footer className="mt-20 border-t border-border pt-8 pb-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Dumbbell className="size-4" aria-hidden />
          </span>
          Fitness Gym Companion
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground sm:text-left">
        &copy; {new Date().getFullYear()} Fitness Gym Companion.
      </p>
    </footer>
  );
}
