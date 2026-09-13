import { listPendingOps, removeOp, updateOp, getPendingCount, type PendingOp } from "./queue";

export type SyncStatus = "offline" | "online" | "syncing" | "synced" | "sync-failed";

type Listener = (status: SyncStatus, pendingCount: number) => void;

async function applyOp(op: PendingOp): Promise<void> {
  const headers = { "Content-Type": "application/json" };

  switch (op.type) {
    case "start-session": {
      const { workoutId, ...rest } = op.payload as { workoutId: string };
      const res = await fetch(`/api/workouts/${workoutId}/start`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...rest, clientId: op.id }),
      });
      if (!res.ok) throw new Error(`start-session failed: ${res.status}`);
      return;
    }
    case "log-set": {
      const { sessionId, ...rest } = op.payload as { sessionId: string };
      const res = await fetch(`/api/sessions/${sessionId}/sets`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...rest, clientId: op.id }),
      });
      if (!res.ok && res.status !== 409) throw new Error(`log-set failed: ${res.status}`);
      return;
    }
    case "complete-session": {
      const { sessionId, ...rest } = op.payload as { sessionId: string };
      const res = await fetch(`/api/sessions/${sessionId}/complete`, {
        method: "POST",
        headers,
        body: JSON.stringify(rest),
      });
      if (!res.ok && res.status !== 409) throw new Error(`complete-session failed: ${res.status}`);
      return;
    }
  }
}

type OpSyncedListener = (opId: string) => void;

class SyncManager {
  private listeners = new Set<Listener>();
  private opSyncedListeners = new Set<OpSyncedListener>();
  private status: SyncStatus = "online";
  private syncing = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (typeof window === "undefined") return;
    this.status = navigator.onLine ? "online" : "offline";
    window.addEventListener("online", () => this.handleOnline());
    window.addEventListener("offline", () => this.setStatus("offline"));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && navigator.onLine) void this.processQueue();
    });
    this.intervalId = setInterval(() => {
      if (navigator.onLine) void this.processQueue();
    }, 10000);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    void this.emit();
    return () => this.listeners.delete(listener);
  }

  /** Notifies when a queued operation (identified by its clientId) is confirmed synced,
   * so UI that optimistically rendered it as "pending" can reconcile to "synced". */
  onOpSynced(listener: OpSyncedListener): () => void {
    this.opSyncedListeners.add(listener);
    return () => this.opSyncedListeners.delete(listener);
  }

  private async emit() {
    const pendingCount = typeof window !== "undefined" ? await getPendingCount() : 0;
    this.listeners.forEach((l) => l(this.status, pendingCount));
  }

  private setStatus(status: SyncStatus) {
    this.status = status;
    void this.emit();
  }

  private async handleOnline() {
    this.setStatus("online");
    await this.processQueue();
  }

  async processQueue(): Promise<void> {
    if (this.syncing || typeof window === "undefined" || !navigator.onLine) return;
    const ops = await listPendingOps();
    if (ops.length === 0) return;

    this.syncing = true;
    this.setStatus("syncing");
    let hadFailure = false;

    for (const op of ops) {
      try {
        await applyOp(op);
        await removeOp(op.id);
        this.opSyncedListeners.forEach((l) => l(op.id));
      } catch (error) {
        hadFailure = true;
        await updateOp({ ...op, status: "failed", attempts: op.attempts + 1, lastError: String(error) });
      }
    }

    this.syncing = false;
    this.setStatus(hadFailure ? "sync-failed" : "synced");
    if (!hadFailure) {
      setTimeout(() => {
        if (this.status === "synced") this.setStatus(navigator.onLine ? "online" : "offline");
      }, 4000);
    }
  }

  retryNow() {
    void this.processQueue();
  }
}

export const syncManager = typeof window !== "undefined" ? new SyncManager() : null;
