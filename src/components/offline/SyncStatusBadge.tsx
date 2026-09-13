"use client";

import { Wifi, WifiOff, RotateCw, CheckCircle2, AlertCircle } from "lucide-react";
import { useSyncStatus } from "@/lib/offline/useSyncStatus";
import { cn } from "@/lib/utils";

const CONFIG: Record<
  string,
  { label: string; icon: typeof Wifi; className: string; animate?: string }
> = {
  online: { label: "Online", icon: Wifi, className: "text-muted-foreground" },
  offline: {
    label: "Offline - changes saved on device",
    icon: WifiOff,
    className: "text-amber-600 dark:text-amber-400 gym:text-amber-400",
  },
  syncing: {
    label: "Syncing...",
    icon: RotateCw,
    className: "text-sky-600 dark:text-sky-400 gym:text-sky-400",
    animate: "animate-spin",
  },
  synced: {
    label: "Synced",
    icon: CheckCircle2,
    className: "text-emerald-600 dark:text-emerald-400 gym:text-emerald-400",
  },
  "sync-failed": {
    label: "Sync failed",
    icon: AlertCircle,
    className: "text-destructive",
  },
};

export function SyncStatusBadge({ compact = false }: { compact?: boolean }) {
  const { status, pendingCount, retryNow } = useSyncStatus();

  if (status === "online" && pendingCount === 0 && compact) return null;

  const { label, icon: Icon, className, animate } = CONFIG[status];

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full border border-transparent bg-muted/50 px-2.5 py-1 text-xs font-medium transition-colors",
        className
      )}
    >
      <Icon className={cn("size-3.5 shrink-0", animate)} aria-hidden />
      <span>{label}</span>
      {pendingCount > 0 && status !== "syncing" && <span className="tabular-nums">({pendingCount} pending)</span>}
      {status === "sync-failed" && (
        <button onClick={retryNow} className="font-semibold underline underline-offset-2">
          Retry
        </button>
      )}
    </div>
  );
}
