import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const brand = searchParams.get("brand");
    const search = searchParams.get("search");
    const featured = searchParams.get("featured");
    const sort = searchParams.get("sort") || "latest"; // price_asc, price_desc, latest

    const where: any = { isActive: true };

    if (categorySlug) {
      where.category = { slug: categorySlug };
    }
    if (brand) {
      where.brand = { equals: brand, mode: "insensitive" };
    }
    if (featured === "true") {
      where.isFeatured = true;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { brand: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }

    let orderBy: any = { createdAt: "desc" };
    if (sort === "price_asc") orderBy = { sellingPrice: "asc" };
    if (sort === "price_desc") orderBy = { sellingPrice: "desc" };
    if (sort === "name_asc") orderBy = { name: "asc" };

    const products = await prisma.product.findMany({
      where,
      orderBy,
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json({ products });
  } catch (error: any) {
    console.error("Products GET error:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      sku,
      brand,
      description,
      sellingPrice,
      originalPrice,
      stock,
      categoryId,
      isFeatured,
      warrantyInfo,
      specifications,
      imageUrl,
    } = body;

    if (!name || !sku || !brand || !description || !sellingPrice || !categoryId) {
      return NextResponse.json(
        { error: "Required fields missing (name, sku, brand, description, sellingPrice, categoryId)" },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-") + `-${Math.floor(1000 + Math.random() * 9000)}`;

    const discount =
      originalPrice && originalPrice > sellingPrice
        ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
        : 0;

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        sku,
        brand,
        description,
        sellingPrice: Number(sellingPrice),
        originalPrice: Number(originalPrice || sellingPrice),
        discount,
        stock: Number(stock || 0),
        categoryId,
        isFeatured: Boolean(isFeatured),
        warrantyInfo: warrantyInfo || "1 Year Warranty",
        specifications: specifications || {},
        isActive: true,
      },
    });

    if (imageUrl) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: imageUrl,
          alt: product.name,
          isPrimary: true,
        },
      });
    }

    // Add inventory record
    await prisma.inventory.create({
      data: {
        productId: product.id,
        changeType: "RESTOCK",
        quantityChange: Number(stock || 0),
        previousStock: 0,
        newStock: Number(stock || 0),
        notes: "Initial inventory setup on product creation",
      },
    });

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
