import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const updated = await prisma.serviceCategory.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description,
        icon: body.imageUrl !== undefined ? body.imageUrl : body.icon,
        estimatedTurnaround: body.estimatedTurnaround,
        baseInspectionFee: body.baseInspectionFee !== undefined ? Number(body.baseInspectionFee) : undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      },
    });

    return NextResponse.json({ success: true, service: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to update service category" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if bookings exist
    const count = await prisma.serviceBooking.count({
      where: { serviceCategoryId: id },
    });

    if (count > 0) {
      // Soft disable instead of breaking foreign keys
      await prisma.serviceCategory.update({
        where: { id },
        data: { isActive: false },
      });
      return NextResponse.json({
        success: true,
        message: "Category disabled because existing bookings are linked to it.",
      });
    }

    await prisma.serviceCategory.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Category deleted" });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to delete service category" }, { status: 500 });
  }
}
