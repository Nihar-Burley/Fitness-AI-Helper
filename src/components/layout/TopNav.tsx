"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Dumbbell, Shield, LogOut, Search, User as UserIcon } from "lucide-react";
import { motion } from "motion/react";

import { GUEST_NAV_ITEMS, NAV_ITEMS, isNavActive } from "./nav-items";
import { openCommandPalette } from "@/components/command/CommandPalette";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function initials(name?: string | null, email?: string | null) {
  if (name) {
    const parts = name.trim().split(/\s+/);
    return (parts[0]?.[0] ?? "").concat(parts[1]?.[0] ?? "").toUpperCase() || "U";
  }
  return email?.[0]?.toUpperCase() ?? "U";
}

export function TopNav() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  return (
    <header className="site-header sticky top-0 z-40 hidden border-b border-border bg-card md:flex">
      <div className="nav-shell mx-auto flex h-[72px] w-full max-w-[1600px] items-center gap-4 px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-heading text-base font-bold text-foreground">
          <span className="flex size-[34px] items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Dumbbell className="size-4.5" aria-hidden />
          </span>
          <span className="hidden lg:inline">Gym Companion</span>
        </Link>

        <nav aria-label="Primary" className="mx-auto flex items-center gap-0.5 rounded-2xl bg-secondary p-1">
          {(status === "unauthenticated" ? GUEST_NAV_ITEMS : NAV_ITEMS).map((item) => {
            const active = isNavActive(item.href, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-2 rounded-xl px-4 py-2 text-[14.5px] font-semibold transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="top-nav-pill"
                    aria-hidden
                    className="absolute inset-0 rounded-xl bg-card shadow-[0_1px_3px_rgb(0_0_0/0.1)]"
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                  />
                )}
                <Icon aria-hidden className="relative size-4" />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <SyncStatusBadge compact />
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-muted-foreground transition-colors hover:border-muted-foreground hover:text-foreground"
          >
            <Search className="size-4.5" aria-hidden />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden rounded-md border border-border px-1.5 text-xs font-medium xl:inline">Ctrl K</kbd>
            <span className="sr-only xl:hidden">Search</span>
          </button>

          {status === "authenticated" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-xl" aria-label="Account menu">
                  <Avatar className="size-11 rounded-xl">
                    <AvatarFallback className="rounded-xl bg-primary-soft font-heading font-bold text-primary">{initials(session.user?.name, session.user?.email)}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col">
                  <span className="font-medium text-foreground">{session.user?.name ?? "Account"}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">{session.user?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <UserIcon /> Profile
                  </Link>
                </DropdownMenuItem>
                {session.user?.isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">
                      <Shield /> Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => signOut({ callbackUrl: "/" })}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : status === "unauthenticated" ? (
            <>
              <Button asChild size="sm" variant="secondary">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Create account</Link>
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
