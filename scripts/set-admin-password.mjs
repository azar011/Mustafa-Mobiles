// Usage: ADMIN_PASSWORD="new-strong-password" node scripts/set-admin-password.mjs
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 10) {
  console.error("Set ADMIN_PASSWORD (at least 10 characters).");
  process.exit(1);
}

const prisma = new PrismaClient();
const { count } = await prisma.user.updateMany({
  where: { role: "ADMIN" },
  data: { passwordHash: await bcrypt.hash(password, 10) },
});
console.log(`Password updated for ${count} admin account(s).`);
await prisma.$disconnect();
