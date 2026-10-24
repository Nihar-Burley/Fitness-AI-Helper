"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { openCommandPalette } from "@/components/command/CommandPalette";

/** Phone-only Home header: avatar to Profile, greeting, search. Desktop has these in the top bar. */
export function PhoneHeader({ initials, greeting, subline }: { initials: string; greeting: string; subline: string }) {
  return (
    <header className="flex items-center gap-3 md:hidden">
      <Link
        href="/profile"
        aria-label="Your profile and settings"
        className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-primary-soft text-sm font-extrabold text-primary"
      >
        {initials}
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-[19px] font-semibold leading-tight">{greeting}</p>
        <p className="truncate text-[13px] text-muted-foreground">{subline}</p>
      </div>
      <button
        type="button"
        onClick={openCommandPalette}
        aria-label="Search exercises"
        className="flex size-11 shrink-0 items-center justify-center rounded-[14px] border bg-card"
      >
        <Search className="size-5" aria-hidden />
      </button>
    </header>
  );
}
