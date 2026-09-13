"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Dumbbell } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";

export function TopNav() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  return (
    <header className="hidden md:flex sticky top-0 z-40 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-6 py-3 dark:border-slate-800 dark:bg-slate-950/95">
      <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-slate-900 dark:text-white">
        <Dumbbell className="size-6 text-orange-600 dark:text-orange-400" aria-hidden />
        Fitness Gym Companion
      </Link>

      <nav aria-label="Primary" className="flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-3">
        <SyncStatusBadge compact />
        {status === "authenticated" ? (
          <>
            {session.user?.isAdmin && (
              <Link href="/admin" className="text-sm font-medium text-slate-500 hover:text-orange-600 dark:text-slate-400">
                Admin
              </Link>
            )}
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {session.user?.name ?? session.user?.email}
            </span>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Sign out
            </button>
          </>
        ) : status === "unauthenticated" ? (
          <Link
            href="/login"
            className="rounded-md bg-orange-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-700"
          >
            Sign in
          </Link>
        ) : null}
      </div>
    </header>
  );
}
