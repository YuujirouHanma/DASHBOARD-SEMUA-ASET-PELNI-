// Jejak audit — siapa mengubah apa & kapan.
import "server-only";
import { prisma } from "./prisma";

export async function logAudit(params: {
  userId: number | null;
  aksi: string;
  tabel: string;
  recordId?: number | null;
  detail?: string | null;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      userId: params.userId,
      aksi: params.aksi,
      tabel: params.tabel,
      recordId: params.recordId ?? null,
      detail: params.detail ?? null,
    },
  });
}
