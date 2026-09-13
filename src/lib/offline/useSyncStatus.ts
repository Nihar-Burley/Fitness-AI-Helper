"use client";

import { useEffect, useState } from "react";
import { syncManager, type SyncStatus } from "./syncManager";

export function useSyncStatus() {
  const [status, setStatus] = useState<SyncStatus>("online");
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!syncManager) return;
    return syncManager.subscribe((s, count) => {
      setStatus(s);
      setPendingCount(count);
    });
  }, []);

  return { status, pendingCount, retryNow: () => syncManager?.retryNow() };
}
