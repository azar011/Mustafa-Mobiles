import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, mobile, optEmail, oneOf, apiError } from "@/lib/validate";

export async function GET() {
  try {
    if (!(await getAuthenticatedAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const staff = await prisma.staff.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            assignedPickups: true,
            assignedRepairs: true,
            assignedDeliveries: true,
          },
        },
      },
    });
    return NextResponse.json({ staff });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch staff" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const name = text(body.name, "Name", 80);
    const phone = mobile(body.phone);
    const email = optEmail(body.email);
    const role = oneOf(body.role, ["MANAGER", "TECHNICIAN", "PICKUP_AGENT", "DELIVERY_AGENT"] as const, "role");

    if (await prisma.user.findUnique({ where: { phone } })) {
      throw new BadInput("This mobile number is already in use.", 409);
    }

    const staff = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { name, phone, email, role: "STAFF" } });
      return tx.staff.create({ data: { userId: user.id, name, phone, email, role, isAvailable: true } });
    });

    return NextResponse.json({ success: true, staff });
  } catch (error: any) {
    return apiError(error, "Failed to create staff member");
  }
}
