import { prisma } from "./prisma";

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

/** Records one attempt and returns false once `max` attempts were made inside the window. */
export async function allowAttempt(key: string, max: number, windowMinutes: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);
  const where = { entityType: "RATE_LIMIT", entityId: key };
  const used = await prisma.auditLog.count({ where: { ...where, createdAt: { gte: since } } });
  if (used >= max) return false;
  await prisma.auditLog.create({ data: { ...where, action: "ATTEMPT" } });
  return true;
}

export async function clearAttempts(key: string): Promise<void> {
  await prisma.auditLog.deleteMany({ where: { entityType: "RATE_LIMIT", entityId: key } });
}

export async function clearAttemptsStartingWith(prefix: string): Promise<void> {
  await prisma.auditLog.deleteMany({ where: { entityType: "RATE_LIMIT", entityId: { startsWith: prefix } } });
}
