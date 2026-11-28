import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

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
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, description, icon, imageUrl, estimatedTurnaround, baseInspectionFee, sortOrder } = body;

    if (!name || !description) {
      return NextResponse.json({ error: "Name and description are required" }, { status: 400 });
    }

    let slug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-");

    if (!slug) slug = `service-${Date.now().toString().slice(-4)}`;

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
        icon: imageUrl || icon || "Wrench",
        estimatedTurnaround: estimatedTurnaround || "24 - 48 Hours",
        baseInspectionFee: Number(baseInspectionFee) || 0,
        sortOrder: Number(sortOrder) || 0,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, service });
  } catch (error: any) {
    console.error("Create service category error:", error);
    return NextResponse.json({ error: error?.message || "Failed to create service category" }, { status: 500 });
  }
}
