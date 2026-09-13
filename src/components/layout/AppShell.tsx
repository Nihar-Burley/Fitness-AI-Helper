"use client";

import { usePathname } from "next/navigation";
import { TopNav } from "./TopNav";
import { BottomNav } from "./BottomNav";

const CHROME_LESS_PREFIXES = ["/workout/session/"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const chromeLess = CHROME_LESS_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (chromeLess) {
    return <main className="min-h-dvh bg-white dark:bg-slate-950 gym:bg-black">{children}</main>;
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 gym:bg-black gym:text-white">
      <TopNav />
      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-4 md:pb-10">{children}</main>
      <BottomNav />
    </div>
  );
}
