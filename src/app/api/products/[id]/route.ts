import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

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
          include: { customer: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!product) {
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
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const sellingPrice = body.sellingPrice !== undefined ? Number(body.sellingPrice) : existing.sellingPrice;
    const originalPrice = body.originalPrice !== undefined ? Number(body.originalPrice) : existing.originalPrice;
    const discount =
      originalPrice && originalPrice > sellingPrice
        ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
        : 0;

    // Check if stock changed to create inventory record
    if (body.stock !== undefined && Number(body.stock) !== existing.stock) {
      const diff = Number(body.stock) - existing.stock;
      await prisma.inventory.create({
        data: {
          productId: id,
          changeType: diff > 0 ? "RESTOCK" : "ADJUSTMENT",
          quantityChange: diff,
          previousStock: existing.stock,
          newStock: Number(body.stock),
          notes: "Stock updated by admin",
        },
      });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name: body.name,
        brand: body.brand,
        sku: body.sku || undefined,
        description: body.description,
        sellingPrice,
        originalPrice,
        discount,
        stock: body.stock !== undefined ? Number(body.stock) : undefined,
        categoryId: body.categoryId,
        isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : undefined,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
        warrantyInfo: body.warrantyInfo,
        specifications: body.specifications,
      },
    });

    // Update or add product image if provided
    if (body.imageUrl !== undefined) {
      const existingPrimaryImage = await prisma.productImage.findFirst({
        where: { productId: id },
        orderBy: { sortOrder: "asc" },
      });

      if (existingPrimaryImage) {
        await prisma.productImage.update({
          where: { id: existingPrimaryImage.id },
          data: {
            url: body.imageUrl,
            alt: body.name || existing.name,
          },
        });
      } else if (body.imageUrl) {
        await prisma.productImage.create({
          data: {
            productId: id,
            url: body.imageUrl,
            alt: body.name || existing.name,
            isPrimary: true,
            sortOrder: 0,
          },
        });
      }
    }

    const fullProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json({ success: true, product: fullProduct });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin(true);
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
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
