import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await getAuthenticatedAdmin(true);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: admin.userId },
    include: { adminProfile: true },
  });

  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin profile not found" }, { status: 404 });
  }

  return NextResponse.json({
    admin: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      designation: user.adminProfile?.designation || "Administrator",
      permissions: user.adminProfile?.permissions || "ALL",
    },
  });
}
