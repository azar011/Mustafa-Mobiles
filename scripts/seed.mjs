import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Starting database seeding for Mustafa Mobile...");

  // 1. Business Settings
  const settings = await prisma.businessSettings.upsert({
    where: { id: "default" },
    update: {
      shopName: "Mustafa Mobiles",
      address: "No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020",
      latitude: 10.7868911,
      longitude: 78.7003777,
      googleMapsUrl: "https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6",
      maxServiceRadiusKm: 20.0,
      pickupFee: 50.0,
      baseDeliveryFee: 40.0,
      freeDeliveryThreshold: 999.0,
      contactPhone: "+91 63801 66056",
      whatsappNumber: "916380166056",
      contactEmail: "support@mustafamobile.com",
      workingHours: "Monday - Saturday: 9:30 AM - 10:00 PM (Sunday Closed)",
      paymentGateway: "RAZORPAY",
      isPaymentTestMode: true,
      razorpayKeyId: "rzp_test_mustafamobile",
      razorpayKeySecret: "rzp_secret_key_mock_2026",
      bankAccountName: "Mustafa Mobiles",
      bankAccountNumber: "50200012345678",
      bankName: "HDFC Bank",
      bankIfsc: "HDFC0001234",
      bankBranch: "Tiruchirappalli Cantonment",
      businessUpiId: "6380166056@upi",
      isStorePickupEnabled: true,
    },
    create: {
      id: "default",
      shopName: "Mustafa Mobiles",
      address: "No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020",
      latitude: 10.7868911,
      longitude: 78.7003777,
      googleMapsUrl: "https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6",
      maxServiceRadiusKm: 20.0,
      pickupFee: 50.0,
      baseDeliveryFee: 40.0,
      freeDeliveryThreshold: 999.0,
      contactPhone: "+91 63801 66056",
      whatsappNumber: "916380166056",
      contactEmail: "support@mustafamobile.com",
      workingHours: "Monday - Saturday: 9:30 AM - 10:00 PM (Sunday Closed)",
      paymentGateway: "RAZORPAY",
      isPaymentTestMode: true,
      razorpayKeyId: "rzp_test_mustafamobile",
      razorpayKeySecret: "rzp_secret_key_mock_2026",
      bankAccountName: "Mustafa Mobiles",
      bankAccountNumber: "50200012345678",
      bankName: "HDFC Bank",
      bankIfsc: "HDFC0001234",
      bankBranch: "Tiruchirappalli Cantonment",
      businessUpiId: "6380166056@upi",
      isStorePickupEnabled: true,
    },
  });
  console.log("✔ Business settings initialized");

  // 2. Admin User
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 10) {
    throw new Error("Set ADMIN_PASSWORD (at least 10 characters) before seeding.");
  }
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@mustafamobile.com" },
    update: {
      name: "Mustafa Khan",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
    create: {
      email: "admin@mustafamobile.com",
      phone: "9826012345",
      name: "Mustafa Khan",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: {
      designation: "Founder & Master Technician",
      permissions: "ALL",
    },
    create: {
      userId: adminUser.id,
      designation: "Founder & Master Technician",
      permissions: "ALL",
    },
  });
  console.log("✔ Admin account created: admin@mustafamobile.com");

  // 3. Staff Members
  const staffData = [
    { name: "Ramesh Verma", phone: "9826011111", email: "ramesh@mustafamobile.com", role: "TECHNICIAN" },
    { name: "Rajesh Sharma", phone: "9826044444", email: "rajesh@mustafamobile.com", role: "TECHNICIAN" },
    { name: "Suresh Patel", phone: "9826022222", email: "suresh@mustafamobile.com", role: "PICKUP_AGENT" },
    { name: "Imran Sheikh", phone: "9826033333", email: "imran@mustafamobile.com", role: "DELIVERY_AGENT" },
  ];

  for (const staff of staffData) {
    const user = await prisma.user.upsert({
      where: { phone: staff.phone },
      update: { name: staff.name, email: staff.email, role: "STAFF" },
      create: { name: staff.name, phone: staff.phone, email: staff.email, role: "STAFF" },
    });
    await prisma.staff.upsert({
      where: { userId: user.id },
      update: { role: staff.role, name: staff.name, phone: staff.phone, email: staff.email },
      create: { userId: user.id, role: staff.role, name: staff.name, phone: staff.phone, email: staff.email },
    });
  }
  console.log("✔ Staff members seeded");

  // 4. Service Categories
  const services = [
    {
      name: "Display Replacement",
      slug: "display-replacement",
      description: "Original & OEM AMOLED, OLED, and IPS LCD screens with 6-month replacement warranty.",
      icon: "Smartphone",
      estimatedTurnaround: "2 - 4 Hours",
      baseInspectionFee: 0,
      sortOrder: 1,
    },
    {
      name: "Battery Replacement",
      slug: "battery-replacement",
      description: "Brand-grade lithium polymer batteries with 100% battery health restore and heat protection.",
      icon: "BatteryCharging",
      estimatedTurnaround: "1 - 2 Hours",
      baseInspectionFee: 0,
      sortOrder: 2,
    },
    {
      name: "Charging Problem",
      slug: "charging-problem",
      description: "Type-C and Lightning sub-board replacement, charging IC repair, and fast charging repair.",
      icon: "Zap",
      estimatedTurnaround: "2 - 3 Hours",
      baseInspectionFee: 0,
      sortOrder: 3,
    },
    {
      name: "Speaker Repair",
      slug: "speaker-repair",
      description: "Fix crackling sounds, low volume, distorted audio, or dead bottom loud speaker.",
      icon: "Volume2",
      estimatedTurnaround: "2 Hours",
      baseInspectionFee: 0,
      sortOrder: 4,
    },
    {
      name: "Microphone Repair",
      slug: "microphone-repair",
      description: "Crystal-clear call audio restoration, secondary mic repair, and voice circuit troubleshooting.",
      icon: "Mic",
      estimatedTurnaround: "2 Hours",
      baseInspectionFee: 0,
      sortOrder: 5,
    },
    {
      name: "Camera Repair",
      slug: "camera-repair",
      description: "OIS blur fix, front selfie shooter, ultrawide lens replacement, and camera glass restoration.",
      icon: "Camera",
      estimatedTurnaround: "3 - 5 Hours",
      baseInspectionFee: 0,
      sortOrder: 6,
    },
    {
      name: "Software Installation",
      slug: "software-installation",
      description: "Official stock ROM flashing, bootloop recovery, bricked device revive, with data preservation.",
      icon: "Download",
      estimatedTurnaround: "2 - 4 Hours",
      baseInspectionFee: 0,
      sortOrder: 7,
    },
    {
      name: "Software Troubleshooting",
      slug: "software-troubleshooting",
      description: "Virus/malware removal, extreme lagging resolution, Google Account & Play Store issues.",
      icon: "Cpu",
      estimatedTurnaround: "1 - 2 Hours",
      baseInspectionFee: 0,
      sortOrder: 8,
    },
    {
      name: "Water Damage",
      slug: "water-damage",
      description: "Deep ultrasonic chemical wash, circuit short-circuit detection, and liquid damage revival.",
      icon: "Droplets",
      estimatedTurnaround: "24 - 48 Hours",
      baseInspectionFee: 150,
      sortOrder: 9,
    },
    {
      name: "Back Panel Replacement",
      slug: "back-panel-replacement",
      description: "Original Gorilla Glass and composite back glass housing replacement with precision adhesive seal.",
      icon: "Layers",
      estimatedTurnaround: "2 - 3 Hours",
      baseInspectionFee: 0,
      sortOrder: 10,
    },
    {
      name: "General Service",
      slug: "general-service",
      description: "Comprehensive 24-point mobile diagnosis, ear speaker mesh de-dusting, and sanitization.",
      icon: "Wrench",
      estimatedTurnaround: "1 Hour",
      baseInspectionFee: 100,
      sortOrder: 11,
    },
    {
      name: "Other Issues",
      slug: "other-issues",
      description: "Advanced motherboard chip-level repair, dead phone revival, unknown fault diagnostics.",
      icon: "HelpCircle",
      estimatedTurnaround: "24 - 48 Hours",
      baseInspectionFee: 100,
      sortOrder: 12,
    },
  ];

  for (const s of services) {
    await prisma.serviceCategory.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }
  console.log("✔ 12 Service categories seeded");

  // 5. Product Categories
  const categories = [
    { name: "Smartphones", slug: "smartphones", description: "Latest flagship and value smartphones", icon: "Smartphone" },
    { name: "Android Phones", slug: "android-phones", description: "Best Android phones from top brands", icon: "Cpu" },
    { name: "iPhones", slug: "iphones", description: "Authentic Apple iPhones with warranty", icon: "Apple" },
    { name: "Chargers", slug: "chargers", description: "Fast adapters, GaN chargers, wireless pads", icon: "Zap" },
    { name: "Earphones", slug: "earphones", description: "Wired and in-ear earphones with rich bass", icon: "Headphones" },
    { name: "Headphones", slug: "headphones", description: "Over-ear wireless noise cancelling headphones", icon: "Headphones" },
    { name: "Bluetooth Speakers", slug: "bluetooth-speakers", description: "Waterproof portable sound systems", icon: "Volume2" },
    { name: "Power Banks", slug: "power-banks", description: "High-capacity fast charging power banks", icon: "BatteryCharging" },
    { name: "USB Cables", slug: "usb-cables", description: "Braided Type-C, Lightning, and 3-in-1 cables", icon: "Cable" },
    { name: "Mobile Covers", slug: "mobile-covers", description: "Shockproof, leather, and slim cases", icon: "Shield" },
    { name: "Screen Protectors", slug: "screen-protectors", description: "9H tempered glass and privacy protectors", icon: "ShieldCheck" },
    { name: "Memory Cards", slug: "memory-cards", description: "High speed Class 10 MicroSD cards", icon: "HardDrive" },
    { name: "Other Accessories", slug: "other-accessories", description: "Car mounts, phone grips, OTG adapters", icon: "Package" },
  ];

  const catMap = {};
  for (const c of categories) {
    const created = await prisma.category.upsert({
      where: { slug: c.slug },
      update: c,
      create: c,
    });
    catMap[c.slug] = created.id;
  }
  console.log("✔ 13 Product categories seeded");

  // 6. Products
  const products = [
    {
      name: "iPhone 15 Pro (128GB, Natural Titanium)",
      slug: "iphone-15-pro-128gb-natural-titanium",
      sku: "APL-IP15P-128-NT",
      brand: "Apple",
      description: "Forged in titanium and featuring the groundbreaking A17 Pro chip, customizable Action button, and the most versatile iPhone camera system ever.",
      sellingPrice: 124999,
      originalPrice: 134900,
      discount: 7,
      stock: 12,
      warrantyInfo: "1 Year Official Apple Warranty",
      specifications: {
        Processor: "A17 Pro chip",
        Display: "6.1-inch Super Retina XDR OLED 120Hz ProMotion",
        Storage: "128 GB",
        Camera: "48MP Main + 12MP Ultra Wide + 12MP Telephoto 3x",
        Build: "Aerospace-grade titanium design",
      },
      isFeatured: true,
      categoryId: catMap["iphones"],
      image: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Samsung Galaxy S24 (256GB, Onyx Black)",
      slug: "samsung-galaxy-s24-256gb-onyx-black",
      sku: "SAM-S24-256-BLK",
      brand: "Samsung",
      description: "Galaxy AI is here. Search like never before, get real-time voice translation on a call, and format your notes into a clear summary.",
      sellingPrice: 74999,
      originalPrice: 79999,
      discount: 6,
      stock: 18,
      warrantyInfo: "1 Year Samsung India Warranty",
      specifications: {
        Processor: "Exynos 2400 / Snapdragon 8 Gen 3",
        Display: "6.2-inch FHD+ Dynamic AMOLED 2X 120Hz",
        RAM: "8 GB",
        Storage: "256 GB",
        Battery: "4000 mAh with 25W Fast Charging",
      },
      isFeatured: true,
      categoryId: catMap["android-phones"],
      image: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "OnePlus Nord CE 4 (128GB, Dark Chrome)",
      slug: "oneplus-nord-ce-4-128gb-dark-chrome",
      sku: "1P-NORD-CE4-128",
      brand: "OnePlus",
      description: "Featuring Snapdragon 7 Gen 3, 100W SUPERVOOC charging, and 5500 mAh battery for non-stop performance.",
      sellingPrice: 24999,
      originalPrice: 26999,
      discount: 7,
      stock: 25,
      warrantyInfo: "1 Year OnePlus Warranty",
      specifications: {
        Processor: "Snapdragon 7 Gen 3",
        Display: "6.7-inch 120Hz AMOLED",
        Charging: "100W SUPERVOOC",
        Battery: "5500 mAh",
      },
      isFeatured: true,
      categoryId: catMap["smartphones"],
      image: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Apple 20W USB-C Power Adapter",
      slug: "apple-20w-usb-c-power-adapter",
      sku: "APL-20W-ADPT",
      brand: "Apple",
      description: "Fast, efficient charging at home, in the office, or on the go. Compatible with any USB-C enabled device.",
      sellingPrice: 1699,
      originalPrice: 1900,
      discount: 11,
      stock: 50,
      warrantyInfo: "6 Months Apple Warranty",
      specifications: {
        Output: "20 Watt Fast Charging",
        Port: "USB Type-C",
        Compatibility: "iPhone 11 through iPhone 16 series, iPad",
      },
      isFeatured: true,
      categoryId: catMap["chargers"],
      image: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Anker 65W GaN Fast Charger (3-Port)",
      slug: "anker-65w-gan-fast-charger",
      sku: "ANK-65W-GAN",
      brand: "Anker",
      description: "High-speed multi-device GaN II charger for phone, tablet, and USB-C laptop simultaneously.",
      sellingPrice: 3499,
      originalPrice: 4299,
      discount: 18,
      stock: 30,
      warrantyInfo: "18 Months Anker Warranty",
      specifications: {
        TotalPower: "65W Max",
        Ports: "2x USB-C + 1x USB-A",
        Technology: "Gallium Nitride (GaN II)",
      },
      isFeatured: false,
      categoryId: catMap["chargers"],
      image: "https://images.unsplash.com/photo-1622445262464-84b14e3295b6?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "boAt Airdopes 141 ANC TWS Earbuds",
      slug: "boat-airdopes-141-anc-tws",
      sku: "BOAT-AD141-ANC",
      brand: "boAt",
      description: "Active Noise Cancellation up to 32dB, ENx tech for clear voice calls, and up to 42 hours total playback.",
      sellingPrice: 1499,
      originalPrice: 2990,
      discount: 50,
      stock: 45,
      warrantyInfo: "1 Year boAt Brand Warranty",
      specifications: {
        ANC: "Up to 32dB Active Noise Cancellation",
        Battery: "42 Hours Playback with case",
        Drivers: "10mm Titanium Drivers",
        WaterResistance: "IPX5 Sweat & Water Resistant",
      },
      isFeatured: true,
      categoryId: catMap["earphones"],
      image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Sony WH-1000XM4 Wireless Noise Cancelling Headphones",
      slug: "sony-wh-1000xm4-wireless-headphones",
      sku: "SNY-WH1000XM4",
      brand: "Sony",
      description: "Industry-leading noise canceling with Dual Noise Sensor technology and next-level music with Edge-AI.",
      sellingPrice: 22990,
      originalPrice: 29990,
      discount: 23,
      stock: 14,
      warrantyInfo: "1 Year Sony India Warranty",
      specifications: {
        BatteryLife: "30 Hours with ANC on",
        Features: "Speak-to-chat, Multipoint connection, Quick Charge",
        Audio: "Hi-Res Audio Wireless with LDAC",
      },
      isFeatured: true,
      categoryId: catMap["headphones"],
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "JBL Flip 6 Portable Bluetooth Speaker",
      slug: "jbl-flip-6-portable-bluetooth-speaker",
      sku: "JBL-FLIP-6-BLU",
      brand: "JBL",
      description: "Bold sound for every adventure. 2-way speaker system delivering loud, crystal-clear, powerful sound with IP67 waterproofing.",
      sellingPrice: 9999,
      originalPrice: 13999,
      discount: 28,
      stock: 20,
      warrantyInfo: "1 Year JBL Warranty",
      specifications: {
        Output: "20W RMS woofer + 10W RMS tweeter",
        Battery: "12 Hours Playtime",
        Durability: "IP67 Waterproof and Dustproof",
      },
      isFeatured: true,
      categoryId: catMap["bluetooth-speakers"],
      image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Mi Power Bank 3i 20000mAh (18W Fast Charging)",
      slug: "mi-power-bank-3i-20000mah",
      sku: "MI-PB3I-20K",
      brand: "Xiaomi",
      description: "Massive 20000mAh capacity with triple port output, two-way fast charging, and advanced 12-layer circuit protection.",
      sellingPrice: 1999,
      originalPrice: 2499,
      discount: 20,
      stock: 40,
      warrantyInfo: "6 Months Brand Warranty",
      specifications: {
        Capacity: "20000 mAh Lithium Polymer",
        Output: "18W Fast Charging",
        Ports: "Dual USB-A + Type-C Input/Output",
      },
      isFeatured: true,
      categoryId: catMap["power-banks"],
      image: "https://images.unsplash.com/photo-1609592424109-dd9892f1b177?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "Spigen Rugged Armor Case for iPhone 15",
      slug: "spigen-rugged-armor-case-iphone-15",
      sku: "SPG-RA-IP15",
      brand: "Spigen",
      description: "Resilient shock absorption with carbon fiber details and Air Cushion Technology for military-grade protection.",
      sellingPrice: 999,
      originalPrice: 1499,
      discount: 33,
      stock: 60,
      warrantyInfo: "6 Months Manufacturer Warranty",
      specifications: {
        Material: "Flexible TPU with Carbon Fiber Design",
        Protection: "Military Grade Air Cushion Tech",
      },
      isFeatured: false,
      categoryId: catMap["mobile-covers"],
      image: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "ESR 9H Tempered Glass Screen Protector (2-Pack)",
      slug: "esr-9h-tempered-glass-screen-protector",
      sku: "ESR-TG-2PK",
      brand: "ESR",
      description: "Military-grade shatterproof tempered glass with easy installation frame and oleophobic anti-fingerprint coating.",
      sellingPrice: 499,
      originalPrice: 899,
      discount: 44,
      stock: 80,
      warrantyInfo: "Replacement Warranty against defects",
      specifications: {
        Hardness: "9H Scratch Resistant",
        Package: "2 Glass Protectors + Align Frame",
      },
      isFeatured: false,
      categoryId: catMap["screen-protectors"],
      image: "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "SanDisk Ultra 128GB microSDXC Memory Card (140MB/s)",
      slug: "sandisk-ultra-128gb-microsdxc",
      sku: "SND-128-U1",
      brand: "SanDisk",
      description: "Fast for better pictures, app performance and Full HD video. Up to 140MB/s transfer speed.",
      sellingPrice: 899,
      originalPrice: 1399,
      discount: 36,
      stock: 50,
      warrantyInfo: "10 Years Limited Warranty",
      specifications: {
        Capacity: "128 GB",
        Speed: "Up to 140 MB/s Read Speed",
        Class: "Class 10, U1, A1 for mobile apps",
      },
      isFeatured: false,
      categoryId: catMap["memory-cards"],
      image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&auto=format&fit=crop&q=80",
    },
    {
      name: "boAt Rugged 1.5m Braided Type-C to Type-C Cable",
      slug: "boat-rugged-1-5m-braided-type-c-cable",
      sku: "BOAT-C2C-15M",
      brand: "boAt",
      description: "Tangle-free, heavy-duty nylon braided cable supporting 65W PD fast charging and 480Mbps data transfer.",
      sellingPrice: 349,
      originalPrice: 699,
      discount: 50,
      stock: 100,
      warrantyInfo: "2 Years boAt Warranty",
      specifications: {
        Length: "1.5 Metres",
        Output: "Up to 65W Power Delivery",
        Material: "Heavy-Duty Braided Nylon",
      },
      isFeatured: false,
      categoryId: catMap["usb-cables"],
      image: "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=800&auto=format&fit=crop&q=80",
    },
  ];

  for (const p of products) {
    const { image, ...productDetails } = p;
    const createdProduct = await prisma.product.upsert({
      where: { sku: p.sku },
      update: productDetails,
      create: productDetails,
    });

    if (image) {
      await prisma.productImage.deleteMany({
        where: { productId: createdProduct.id },
      });
      await prisma.productImage.create({
        data: {
          productId: createdProduct.id,
          url: image,
          alt: p.name,
          isPrimary: true,
        },
      });
    }
  }
  console.log("✔ 13 Real products seeded with specs and images");

  // 7. Coupons
  const coupons = [
    {
      code: "WELCOME50",
      description: "Welcome offer: 50% discount on first service/accessory order",
      discountType: "PERCENTAGE",
      discountValue: 50,
      minOrderAmount: 200,
      maxDiscount: 150,
      endDate: new Date("2028-12-31"),
      usageLimit: 1000,
    },
    {
      code: "MUSTAFA100",
      description: "Flat ₹100 OFF on orders above ₹999",
      discountType: "FIXED",
      discountValue: 100,
      minOrderAmount: 999,
      endDate: new Date("2028-12-31"),
      usageLimit: 500,
    },
    {
      code: "REPAIR10",
      description: "10% discount on mobile accessories",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minOrderAmount: 500,
      maxDiscount: 300,
      endDate: new Date("2028-12-31"),
      usageLimit: 500,
    },
  ];

  for (const cp of coupons) {
    await prisma.coupon.upsert({
      where: { code: cp.code },
      update: cp,
      create: cp,
    });
  }
  console.log("✔ Coupons seeded");

  // 8. Reviews
  let sampleCustomer = await prisma.customer.findFirst({
    where: { phone: "9826099999" },
  });

  if (!sampleCustomer) {
    sampleCustomer = await prisma.customer.create({
      data: {
        name: "Ankit Sharma",
        phone: "9826099999",
        email: "ankit.sharma@example.com",
      },
    });
  }

  const reviews = [
    {
      customerId: sampleCustomer.id,
      rating: 5,
      title: "Super fast doorstep screen replacement!",
      comment: "My OnePlus screen broke in the morning. Mustafa Mobile's pickup agent arrived within 45 minutes, gave a fair estimate, and delivered it back repaired by evening. Phenomenal service!",
    },
    {
      customerId: sampleCustomer.id,
      rating: 5,
      title: "Honest diagnosis and reasonable repair cost",
      comment: "Other shops asked for 4,000 for a dead motherboard, but Mustafa Mobile found it was just a shorted charging capacitor. Fixed for just ₹450. Highly recommended for genuine work!",
    },
    {
      customerId: sampleCustomer.id,
      rating: 5,
      title: "Best mobile shop in the area",
      comment: "Original accessories, courteous staff, and very transparent pricing. The 20 KM pickup and delivery makes it so convenient without wasting half a day in traffic.",
    },
  ];

  await prisma.review.deleteMany();
  for (const rev of reviews) {
    await prisma.review.create({
      data: rev,
    });
  }
  console.log("✔ Customer reviews seeded");

  console.log("🎉 Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
