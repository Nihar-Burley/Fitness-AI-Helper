import { getOfflineDb, type PendingOp, type PendingOpType } from "./db";

export type { PendingOp, PendingOpType } from "./db";

export async function enqueueOp(type: PendingOpType, payload: Record<string, unknown>, id?: string): Promise<PendingOp> {
  const db = await getOfflineDb();
  const op: PendingOp = {
    id: id ?? crypto.randomUUID(),
    type,
    payload,
    createdAt: Date.now(),
    status: "pending",
    attempts: 0,
  };
  await db.put("pendingOps", op);
  return op;
}

export async function listPendingOps(): Promise<PendingOp[]> {
  const db = await getOfflineDb();
  const all = await db.getAll("pendingOps");
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function removeOp(id: string): Promise<void> {
  const db = await getOfflineDb();
  await db.delete("pendingOps", id);
}

export async function updateOp(op: PendingOp): Promise<void> {
  const db = await getOfflineDb();
  await db.put("pendingOps", op);
}

export async function getPendingCount(): Promise<number> {
  const db = await getOfflineDb();
  return db.countFromIndex("pendingOps", "by-status", "pending");
}
