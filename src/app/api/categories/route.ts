import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, num, optUrl, slugify, apiError } from "@/lib/validate";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    return NextResponse.json({ categories });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const name = text(body.name, "Category name", 60);
    const slug = slugify(name);
    if (!slug) throw new BadInput("Category name needs letters or numbers.");

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: optText(body.description, "Description", 500),
        icon: optText(body.icon, "Icon", 40) || "Tag",
        image: optUrl(body.image) || null,
        sortOrder: num(body.sortOrder || 0, "Sort order", { max: 10_000, int: true }),
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return apiError(error, "Failed to create category");
  }
}
