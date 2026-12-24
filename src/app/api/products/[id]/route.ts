import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, num, optUrl, apiError } from "@/lib/validate";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id }, { slug: id }, { sku: id }],
      },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        reviews: {
          where: { isApproved: true },
          // reviewers are public by name only, never phone or email
          include: { customer: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    // a removed product is visible to the admin only
    if (!product || (!product.isActive && !(await getAuthenticatedAdmin()))) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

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

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const has = (key: string) => body[key] !== undefined;
    const sellingPrice = has("sellingPrice") ? num(body.sellingPrice, "Selling price", { min: 1 }) : existing.sellingPrice;
    let originalPrice = has("originalPrice") && body.originalPrice !== ""
      ? num(body.originalPrice, "Original price", { min: 1 })
      : existing.originalPrice;
    if (originalPrice < sellingPrice) {
      if (has("originalPrice")) throw new BadInput("Original price cannot be lower than the selling price.");
      originalPrice = sellingPrice;
    }
    const stock = has("stock") ? num(body.stock, "Stock", { max: 100_000, int: true }) : undefined;
    const imageUrl = has("imageUrl") ? optUrl(body.imageUrl) : undefined;
    const data = {
      name: has("name") ? text(body.name, "Product name", 150) : undefined,
      brand: has("brand") ? text(body.brand, "Brand", 60) : undefined,
      sku: body.sku ? text(body.sku, "SKU", 60) : undefined,
      description: has("description") ? text(body.description, "Description", 3000) : undefined,
      sellingPrice,
      originalPrice,
      discount: Math.round(((originalPrice - sellingPrice) / originalPrice) * 100),
      stock,
      categoryId: has("categoryId") ? text(body.categoryId, "Category") : undefined,
      isFeatured: has("isFeatured") ? Boolean(body.isFeatured) : undefined,
      isActive: has("isActive") ? Boolean(body.isActive) : undefined,
      warrantyInfo: has("warrantyInfo") ? optText(body.warrantyInfo, "Warranty") : undefined,
      specifications: body.specifications,
    };

    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id }, data });
      if (stock !== undefined && stock !== existing.stock) {
        await tx.inventory.create({
          data: {
            productId: id,
            changeType: stock > existing.stock ? "RESTOCK" : "ADJUSTMENT",
            quantityChange: stock - existing.stock,
            previousStock: existing.stock,
            newStock: stock,
            notes: "Stock updated by admin",
          },
        });
      }
      if (imageUrl === undefined) return;
      const primary = await tx.productImage.findFirst({ where: { productId: id }, orderBy: { sortOrder: "asc" } });
      const alt = data.name || existing.name;
      if (!imageUrl) {
        if (primary) await tx.productImage.delete({ where: { id: primary.id } });
      } else if (primary) {
        await tx.productImage.update({ where: { id: primary.id }, data: { url: imageUrl, alt } });
      } else {
        await tx.productImage.create({ data: { productId: id, url: imageUrl, alt, isPrimary: true, sortOrder: 0 } });
      }
    });

    const fullProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json({ success: true, product: fullProduct });
  } catch (error: any) {
    return apiError(error, "Failed to update product");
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
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true, message: "Product deactivated" });
  } catch (error: any) {
    return apiError(error, "Failed to delete product");
  }
}
