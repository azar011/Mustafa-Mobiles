import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, num, optUrl, slugify, apiError } from "@/lib/validate";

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
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const name = text(body.name, "Product name", 150);
    const sku = text(body.sku, "SKU", 60);
    const brand = text(body.brand, "Brand", 60);
    const description = text(body.description, "Description", 3000);
    const categoryId = text(body.categoryId, "Category");
    const sellingPrice = num(body.sellingPrice, "Selling price", { min: 1 });
    const originalPrice = body.originalPrice ? num(body.originalPrice, "Original price", { min: 1 }) : sellingPrice;
    if (originalPrice < sellingPrice) throw new BadInput("Original price cannot be lower than the selling price.");
    const stock = num(body.stock || 0, "Stock", { max: 100_000, int: true });
    const imageUrl = optUrl(body.imageUrl);

    const slug = `${slugify(name) || "product"}-${Math.floor(1000 + Math.random() * 9000)}`;
    const discount = Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);

    // Product, image and first stock entry are saved together or not at all
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name,
          slug,
          sku,
          brand,
          description,
          sellingPrice,
          originalPrice,
          discount,
          stock,
          categoryId,
          isFeatured: Boolean(body.isFeatured),
          warrantyInfo: optText(body.warrantyInfo, "Warranty") || "1 Year Warranty",
          specifications: body.specifications || {},
          isActive: true,
        },
      });
      if (imageUrl) {
        await tx.productImage.create({ data: { productId: created.id, url: imageUrl, alt: name, isPrimary: true } });
      }
      await tx.inventory.create({
        data: {
          productId: created.id,
          changeType: "RESTOCK",
          quantityChange: stock,
          previousStock: 0,
          newStock: stock,
          notes: "Initial inventory setup on product creation",
        },
      });
      return created;
    });

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    return apiError(error, "Failed to create product");
  }
}
