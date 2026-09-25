"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { motion } from "motion/react";
import { Dumbbell, Shield, LogOut, User as UserIcon } from "lucide-react";

import { NAV_ITEMS } from "./nav-items";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useScrollNav } from "@/lib/hooks/useScrollNav";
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
  const { scrolled, hidden } = useScrollNav();
  // The home page ("/") commits to a dark, editorial brand treatment regardless of the visitor's
  // theme preference or auth state - scope the nav to match so it doesn't sit as a light strip on
  // top of a dark hero.
  const isDarkHome = pathname === "/";

  return (
    <header
      className={cn(
        "site-header hidden md:flex sticky z-40 justify-center transition-[top,transform] duration-300 ease-out",
        scrolled ? "top-4" : "top-0",
        hidden ? "-translate-y-28" : "translate-y-0"
      )}
    >
      <div
        className={cn(
          "nav-shell flex w-full items-center justify-between transition-[max-width,border-radius,padding,box-shadow,background-color] duration-300 ease-out",
          isDarkHome && "dark",
          scrolled
            ? "mx-4 max-w-4xl rounded-full border border-border/60 bg-background/90 px-4 py-2 shadow-xl shadow-black/5 backdrop-blur-lg"
            : isDarkHome
              ? "max-w-none rounded-none border-b border-transparent px-6 py-3 shadow-none"
              : "max-w-none rounded-none border-b border-border/70 bg-background/85 px-6 py-3 shadow-none backdrop-blur-lg"
        )}
        // The header is `position: sticky`, in normal flow above the hero (not literally
        // overlapping it), so a plain `bg-transparent` would reveal the page shell's own
        // (light-theme) background behind it rather than the dark hero photo. Painting it the
        // hero's own near-black tone instead reads as seamless with the photo directly below -
        // the same "match, don't literally see through" trick this app's nav has always used.
        style={isDarkHome && !scrolled ? { backgroundColor: "#121110" } : undefined}
      >
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-foreground shrink-0">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/30">
            <Dumbbell className="size-4.5" aria-hidden />
          </span>
          <span className="hidden lg:inline">Fitness Gym Companion</span>
        </Link>

        <nav aria-label="Primary" className="relative flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
              >
                {active && (
                  <motion.span
                    layoutId="top-nav-active-pill"
                    className="absolute inset-0 rounded-full bg-muted"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
                <span
                  className={`relative z-10 ${active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <SyncStatusBadge compact />

          {status === "authenticated" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 rounded-full ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 outline-none">
                  <Avatar className="size-9 border border-border">
                    <AvatarFallback>{initials(session.user?.name, session.user?.email)}</AvatarFallback>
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
            <Button asChild size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
