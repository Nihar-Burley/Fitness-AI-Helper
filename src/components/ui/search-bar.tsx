"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchBarProps extends Omit<React.ComponentProps<"input">, "size"> {
  /** Controls height/icon/text scale - "sm" for compact in-panel search, "lg" for hero placement. */
  size?: "sm" | "default" | "lg";
  containerClassName?: string;
  /** Renders a trailing clear ("x") button when the field has a value; caller owns clearing the value. */
  onClear?: () => void;
  /** "accent" wraps the leading icon in a tinted circular chip instead of a plain glyph. */
  leadingVariant?: "plain" | "accent";
  /** A keyboard-shortcut hint (e.g. "/") rendered as a small key cap on the right, shown only
   * while the field is empty (the clear button takes that spot once there's a value). */
  shortcutHint?: string;
}

const FIELD_SIZE: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "h-9 pr-8 text-sm",
  default: "h-11 pr-9 text-sm",
  lg: "h-13 pr-10 text-base",
};

const FIELD_PL_PLAIN: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "pl-8",
  default: "pl-10",
  lg: "pl-12",
};

const FIELD_PL_ACCENT: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "pl-9",
  default: "pl-11",
  lg: "pl-14",
};

const ICON_POSITION: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "left-2.5 size-3.5",
  default: "left-3.5 size-4",
  lg: "left-4 size-5",
};

const ACCENT_CHIP: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "left-1.5 size-6",
  default: "left-2 size-7",
  lg: "left-2 size-9",
};

const ACCENT_ICON: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "size-3",
  default: "size-3.5",
  lg: "size-4.5",
};

const CLEAR_POSITION: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "right-1.5",
  default: "right-2.5",
  lg: "right-3",
};

const KBD_SIZE: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "h-5 min-w-5 px-1 text-[10px]",
  default: "h-6 min-w-6 px-1.5 text-xs",
  lg: "h-7 min-w-7 px-2 text-sm",
};

/**
 * M3-style search field: fully rounded (stadium) shape on a tonal surface, per
 * https://m3.material.io/components/search/overview. The tonal fill and focus ring pull from the
 * app's theme tokens (`--secondary`, `--ring`, etc.) instead of fixed colors, so it automatically
 * follows dynamic color across light/dark/Gym Mode.
 */
export const SearchBar = React.forwardRef<HTMLInputElement, SearchBarProps>(function SearchBar(
  { className, containerClassName, size = "default", onClear, leadingVariant = "plain", shortcutHint, value, ...props },
  ref
) {
  const showClear = Boolean(onClear) && typeof value === "string" && value.length > 0;
  const showShortcutHint = !showClear && Boolean(shortcutHint) && (typeof value !== "string" || value.length === 0);

  return (
    <div className={cn("relative", containerClassName)}>
      {leadingVariant === "accent" ? (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-primary/15",
            ACCENT_CHIP[size]
          )}
        >
          <Search className={cn("text-primary", ACCENT_ICON[size])} />
        </span>
      ) : (
        <Search
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
            ICON_POSITION[size]
          )}
        />
      )}
      <input
        ref={ref}
        type="search"
        data-slot="search-bar"
        value={value}
        className={cn(
          "flex w-full min-w-0 rounded-full border border-transparent bg-secondary text-foreground placeholder:text-muted-foreground outline-none transition-colors duration-150",
          "[&::-webkit-search-cancel-button]:appearance-none",
          "hover:bg-accent/70",
          "focus-visible:bg-card focus-visible:border-ring/50 focus-visible:ring-[3px] focus-visible:ring-ring/25",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
          FIELD_SIZE[size],
          leadingVariant === "accent" ? FIELD_PL_ACCENT[size] : FIELD_PL_PLAIN[size],
          className
        )}
        {...props}
      />
      {showClear && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={onClear}
          className={cn(
            "absolute top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
            CLEAR_POSITION[size]
          )}
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
      {showShortcutHint && (
        <kbd
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded border border-border bg-background font-mono text-muted-foreground",
            CLEAR_POSITION[size],
            KBD_SIZE[size]
          )}
        >
          {shortcutHint}
        </kbd>
      )}
    </div>
  );
});
