"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { motion } from "motion/react";
import { Dumbbell, Search, Shield, LogOut, User as UserIcon } from "lucide-react";

import { NAV_ITEMS } from "./nav-items";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
    <header className="hidden md:flex sticky top-0 z-40 items-center justify-between border-b border-border/70 bg-background/85 backdrop-blur-lg px-6 py-3">
      <Link href="/" className="flex items-center gap-2 font-semibold text-lg text-foreground shrink-0">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/30">
          <Dumbbell className="size-4.5" aria-hidden />
        </span>
        <span className="hidden lg:inline">Fitness Gym Companion</span>
      </Link>

      <nav aria-label="Primary" className="relative flex items-center gap-0.5 rounded-full border border-border/60 bg-muted/40 p-1">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
            >
              {active && (
                <motion.span
                  layoutId="top-nav-active-pill"
                  className="absolute inset-0 rounded-full bg-background shadow-sm"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <span className={`relative z-10 ${active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="hidden text-muted-foreground xl:flex"
          onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))}
        >
          <Search className="size-3.5" aria-hidden />
          Quick search
          <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            &#8984;K
          </kbd>
        </Button>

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
    </header>
  );
}
