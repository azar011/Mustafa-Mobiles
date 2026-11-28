import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET() {
  try {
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

    const { name, phone, email, role } = await req.json();
    if (!name || !phone || !role) {
      return NextResponse.json({ error: "Name, phone, and role are required" }, { status: 400 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        phone: phone.replace(/\D/g, "").slice(-10),
        email: email || null,
        role: "STAFF",
      },
    });

    const staff = await prisma.staff.create({
      data: {
        userId: user.id,
        name,
        phone: phone.replace(/\D/g, "").slice(-10),
        email: email || null,
        role,
        isAvailable: true,
      },
    });

    return NextResponse.json({ success: true, staff });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to create staff member" }, { status: 500 });
  }
}
