import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export type PendingOpType = "start-session" | "log-set" | "complete-session";

export interface PendingOp {
  /** Client-generated id, doubles as the idempotency key sent to the server. */
  id: string;
  type: PendingOpType;
  payload: Record<string, unknown>;
  createdAt: number;
  status: "pending" | "syncing" | "failed";
  attempts: number;
  lastError?: string;
}

interface FgcOfflineDB extends DBSchema {
  pendingOps: {
    key: string;
    value: PendingOp;
    indexes: { "by-status": string };
  };
  cachedExercises: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<FgcOfflineDB>> | null = null;

export function getOfflineDb() {
  if (typeof window === "undefined") {
    throw new Error("Offline DB is only available in the browser");
  }
  if (!dbPromise) {
    dbPromise = openDB<FgcOfflineDB>("fgc-offline", 1, {
      upgrade(db) {
        const store = db.createObjectStore("pendingOps", { keyPath: "id" });
        store.createIndex("by-status", "status");
        db.createObjectStore("cachedExercises");
      },
    });
  }
  return dbPromise;
}
