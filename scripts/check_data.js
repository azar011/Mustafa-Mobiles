const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany({
    select: { id: true, name: true, slug: true, brand: true, sellingPrice: true, images: true }
  });
  console.log('PRODUCTS COUNT:', products.length);
  console.log(JSON.stringify(products.slice(0, 5), null, 2));

  const services = await prisma.serviceCategory.findMany({
    select: { id: true, name: true, slug: true, description: true, icon: true }
  });
  console.log('SERVICES COUNT:', services.length);
  console.log(JSON.stringify(services, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
