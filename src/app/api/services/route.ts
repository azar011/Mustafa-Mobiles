import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { readBody, text, optText, num, optUrl, slugify, apiError } from "@/lib/validate";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const all = searchParams.get("all");
    const where: any = all === "true" ? {} : { isActive: true };

    const services = await prisma.serviceCategory.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json({ services });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch services" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const name = text(body.name, "Service name", 80);
    const description = text(body.description, "Description", 500);
    const imageUrl = optUrl(body.imageUrl);
    const baseInspectionFee = num(body.baseInspectionFee || 0, "Inspection fee", { max: 100_000 });
    const sortOrder = num(body.sortOrder || 0, "Sort order", { max: 10_000, int: true });

    let slug = slugify(name) || `service-${Date.now().toString().slice(-4)}`;

    const existing = await prisma.serviceCategory.findUnique({
      where: { slug },
    });

    if (existing) {
      slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    const service = await prisma.serviceCategory.create({
      data: {
        name,
        slug,
        description,
        icon: imageUrl || optText(body.icon, "Icon", 40) || "Wrench",
        estimatedTurnaround: optText(body.estimatedTurnaround, "Turnaround", 60) || "24 - 48 Hours",
        baseInspectionFee,
        sortOrder,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, service });
  } catch (error: any) {
    return apiError(error, "Failed to create service category");
  }
}
