"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

import { NAV_ITEMS } from "./nav-items";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const isDarkHome = pathname === "/";

  return (
    <nav
      aria-label="Primary"
      className={cn(
        "fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-lg pb-[env(safe-area-inset-bottom)] md:hidden transition-colors",
        isDarkHome ? "dark border-transparent bg-background/90" : "border-border/70 bg-background/90"
      )}
    >
      <ul className="grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium min-h-[56px]"
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active-dot"
                    className="absolute top-1.5 size-1 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <Icon
                  aria-hidden
                  className={`size-6 transition-transform ${active ? "scale-105 text-primary" : "text-muted-foreground"}`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span className={active ? "text-primary" : "text-muted-foreground"}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
