import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin, hashPassword } from "@/lib/auth";
import { clearAttempts, clearAttemptsStartingWith } from "@/lib/rate-limit";
import { readBody, mobile, apiError } from "@/lib/validate";

// The customer asks on WhatsApp. We set a random PIN and the admin sends it to that number,
// so the account is never left open for someone else to claim.
export async function POST(req: Request) {
  if (!(await getAuthenticatedAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  let clean: string;
  try {
    clean = mobile((await readBody(req)).phone);
  } catch (error) {
    return apiError(error, "Could not reset the PIN.");
  }
  const pin = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { count } = await prisma.user.updateMany({
    where: { phone: clean, role: "CUSTOMER" },
    data: { passwordHash: await hashPassword(pin) },
  });
  if (!count) {
    return NextResponse.json({ error: "No account with this number." }, { status: 404 });
  }
  await clearAttempts(`pin-phone:${clean}`);
  await clearAttemptsStartingWith(`pin:${clean}:`);
  return NextResponse.json({ success: true, pin });
}
