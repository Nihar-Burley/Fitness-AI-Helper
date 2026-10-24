"use client";

import { usePathname } from "next/navigation";
import { TopNav } from "./TopNav";
import { BottomNav } from "./BottomNav";
import { PageTransition } from "./PageTransition";

const CHROME_LESS_PREFIXES = ["/workout/session/"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const chromeLess = CHROME_LESS_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (chromeLess) {
    return <main className="min-h-dvh bg-background">{children}</main>;
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <TopNav />
      <main className="mx-auto w-full max-w-[1600px] px-4 pb-32 pt-5 md:px-6 md:pb-12 md:pt-8">
        <PageTransition>{children}</PageTransition>
      </main>
      <BottomNav />
    </div>
  );
}
