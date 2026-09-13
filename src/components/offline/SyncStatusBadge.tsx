"use client";

import { Wifi, WifiOff, RotateCw, CheckCircle2, AlertCircle } from "lucide-react";
import { useSyncStatus } from "@/lib/offline/useSyncStatus";

const CONFIG: Record<
  string,
  { label: string; icon: typeof Wifi; className: string }
> = {
  online: { label: "Online", icon: Wifi, className: "text-slate-500 dark:text-slate-400" },
  offline: {
    label: "Offline - changes saved on device",
    icon: WifiOff,
    className: "text-amber-600 dark:text-amber-400",
  },
  syncing: { label: "Syncing...", icon: RotateCw, className: "text-blue-600 dark:text-blue-400 animate-pulse" },
  synced: { label: "Synced", icon: CheckCircle2, className: "text-emerald-600 dark:text-emerald-400" },
  "sync-failed": { label: "Sync failed", icon: AlertCircle, className: "text-red-600 dark:text-red-400" },
};

export function SyncStatusBadge({ compact = false }: { compact?: boolean }) {
  const { status, pendingCount, retryNow } = useSyncStatus();

  if (status === "online" && pendingCount === 0 && compact) return null;

  const { label, icon: Icon, className } = CONFIG[status];

  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium ${className}`}>
      <Icon className="size-3.5" aria-hidden />
      <span>{label}</span>
      {pendingCount > 0 && status !== "syncing" && <span>({pendingCount} pending)</span>}
      {status === "sync-failed" && (
        <button onClick={retryNow} className="underline">
          Retry
        </button>
      )}
    </div>
  );
}
