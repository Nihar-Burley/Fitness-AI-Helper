"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Play } from "lucide-react";
import { motion } from "motion/react";

import { DOCK_LEFT, DOCK_RIGHT, GUEST_DOCK_RIGHT, isNavActive, type NavItem } from "./nav-items";
import { QuickStartSheet } from "./QuickStartSheet";
import { cn } from "@/lib/utils";

function DockLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isNavActive(item.href, pathname);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-full flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition-opacity",
        active ? "opacity-100" : "opacity-60 hover:opacity-90",
      )}
    >
      <Icon
        aria-hidden
        className="size-[22px]"
        strokeWidth={active ? 2.4 : 2}
      />
      {item.label}
      {active && (
        <motion.span
          layoutId="dock-active"
          aria-hidden
          className="absolute bottom-1 h-1 w-1 rounded-full bg-primary"
          transition={{ type: "spring", stiffness: 500, damping: 36 }}
        />
      )}
    </Link>
  );
}

/**
 * Phone navigation: a floating dock with a raised Start button in the middle. Start opens the
 * quick-start sheet (resume or start any workout from any page), which also links to Workouts.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { status } = useSession();
  const onWorkouts = pathname.startsWith("/workouts") && !pathname.startsWith("/workouts/templates");

  return (
    <nav
      aria-label="Primary"
      data-dock
      className="fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 md:hidden"
    >
      <div className="mx-auto grid h-[66px] max-w-md grid-cols-5 items-center rounded-[24px] bg-inverse px-1.5 text-inverse-foreground shadow-pop">
        {DOCK_LEFT.map((item) => (
          <DockLink key={item.href} item={item} pathname={pathname} />
        ))}

        <div className="flex justify-center">
          {status === "authenticated" ? (
            <QuickStartSheet
              trigger={
                <button
                  type="button"
                  aria-label="Start a workout"
                  className={cn(
                    "-mt-7 flex size-[58px] items-center justify-center rounded-[20px] bg-primary text-primary-foreground ring-[5px] ring-background transition-transform active:scale-95",
                    onWorkouts && "outline-2 outline-offset-4 outline-primary",
                  )}
                >
                  <Play className="size-6 fill-current" aria-hidden />
                </button>
              }
            />
          ) : (
            <Link
              href="/login?callbackUrl=/workouts"
              aria-label="Sign in to start a workout"
              className="-mt-7 flex size-[58px] items-center justify-center rounded-[20px] bg-primary text-primary-foreground ring-[5px] ring-background"
            >
              <Play className="size-6 fill-current" aria-hidden />
            </Link>
          )}
        </div>

        {(status === "unauthenticated" ? GUEST_DOCK_RIGHT : DOCK_RIGHT).map((item) => (
          <DockLink key={item.href} item={item} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
