import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { readBody, text, optText, num, optUrl, apiError } from "@/lib/validate";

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
    const body = await readBody(req);
    const has = (key: string) => body[key] !== undefined;

    const updated = await prisma.serviceCategory.update({
      where: { id },
      data: {
        name: has("name") ? text(body.name, "Service name", 80) : undefined,
        description: has("description") ? text(body.description, "Description", 500) : undefined,
        // an empty image link falls back to the chosen icon
        icon: has("imageUrl") || has("icon")
          ? optUrl(body.imageUrl) || optText(body.icon, "Icon", 1000) || "Wrench"
          : undefined,
        estimatedTurnaround: has("estimatedTurnaround") ? optText(body.estimatedTurnaround, "Turnaround", 60) : undefined,
        baseInspectionFee: has("baseInspectionFee") ? num(body.baseInspectionFee || 0, "Inspection fee", { max: 100_000 }) : undefined,
        isActive: has("isActive") ? Boolean(body.isActive) : undefined,
        sortOrder: has("sortOrder") ? num(body.sortOrder || 0, "Sort order", { max: 10_000, int: true }) : undefined,
      },
    });

    return NextResponse.json({ success: true, service: updated });
  } catch (error: any) {
    return apiError(error, "Failed to update service category");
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
    return apiError(error, "Failed to delete service category");
  }
}
