# MUSTAFA MOBILE - Mobile Retail & Doorstep Service Management System

A production-ready, full-stack mobile phone service, repair, doorstep pickup/delivery, and e-commerce platform built for **Mustafa Mobile**.

---

## 📱 Business Information

- **Business Name:** Mustafa Mobile
- **Physical Shop Location:** 53, Moti Bunglow Main Road, Shivaji Nagar, Itawa, Dewas - 455001, Madhya Pradesh, India
- **Reference Coordinates:** Latitude `22.9654`, Longitude `76.0534`
- **Google Maps Link:** [https://maps.app.goo.gl/FpQ74kbyTEPokhEh9](https://maps.app.goo.gl/FpQ74kbyTEPokhEh9)
- **Support Contact:** `+91 98260 12345`
- **WhatsApp Support:** `+91 98260 12345`
- **Email:** `support@mustafamobile.com`
- **Working Hours:** Monday – Saturday: 9:30 AM – 9:00 PM | Sunday: 10:00 AM – 7:00 PM

---

## 🚀 Key Features

### 1. Dual Interface Architecture
- **Customer Facing Website:** Modern, mobile-first responsive retail and repair booking portal.
- **Secure Admin Management Console (`/admin`):** Comprehensive 18-module administrative system with metrics, charts, repair quotations, pickup/delivery tracking, inventory, and staff rosters.

### 2. 20 KM Doorstep Service & Delivery Restriction
- Real-time driving distance validation from the shop coordinates using Google Maps Routes API / Distance Matrix API with accurate road circuity geodesic fallbacks.
- **Within 20 KM:** Doorstep pickup and delivery is enabled. Clear pickup fees are displayed.
- **Beyond 20 KM:** Doorstep service is strictly blocked both on the frontend and validated on the backend API. Customers are provided with driving directions and invited to visit the physical store.
- **Configurable Radius:** The 20 KM radius limit is completely configurable in `/admin/settings`.

### 3. Multi-Step Mobile Repair Booking (7 Steps)
1. **Select Service:** Loaded dynamically from active database categories (Screen, Battery, Charging, Audio, Software, Water Damage, etc.).
2. **Device Information:** Collects customer name, 10-digit mobile number, email, brand, model, detailed problem description, and optional device photos.
3. **Customer Address:** Detailed address with auto-detect GPS location button and address fields.
4. **Distance Validation:** Real-time distance calculation against Mustafa Mobile shop reference.
5. **Pickup Charges:** Transparent breakdown showing mandatory initial pickup fee (₹50) and explaining that repair charges are quoted after inspection.
6. **Payment Gateway Integration:** Integrated UPI, Cards, and Net Banking payment modal.
7. **Booking Confirmation:** Generates reference `MM-SRV-2026-XXXXX` with printable receipt and direct tracking link.

### 4. 17-Stage Service & Repair Lifecycle Workflow
1. `PENDING_PAYMENT`
2. `PAYMENT_COMPLETED`
3. `PICKUP_REQUESTED`
4. `PICKUP_ASSIGNED`
5. `DEVICE_PICKED_UP`
6. `RECEIVED_AT_SHOP`
7. `UNDER_INSPECTION`
8. `REPAIR_ESTIMATE_PREPARED`
9. `AWAITING_CUSTOMER_APPROVAL`
10. `REPAIR_APPROVED`
11. `REPAIR_IN_PROGRESS`
12. `REPAIR_COMPLETED`
13. `READY_FOR_DELIVERY`
14. `DELIVERY_ASSIGNED`
15. `OUT_FOR_DELIVERY`
16. `DELIVERED`
17. `CANCELLED`

### 5. Interactive Customer Quotation Approval
- Technicians prepare itemized quotations with separate spare parts and labour charges.
- Customers can view quotation breakdowns in the tracking portal (`/track`).
- Customers can **Approve** or **Decline** repairs. If approved, customers can pay the remaining repair balance online.

### 6. Full E-Commerce Shopping Module
- Complete catalog across 13 product categories (Smartphones, Chargers, Earphones, Power Banks, etc.).
- Cart management with promo coupon validation (`WELCOME50`, `MUSTAFA100`, `REPAIR10`).
- Checkout enforces the same 20 KM radius for home delivery with free in-store pickup options.
- Order reference: `MM-ORD-2026-XXXXX`.

### 7. Secure Admin Suite (18 Sidebar Modules)
1. **Dashboard:** 10 metric cards, 7-day revenue velocity chart, stream breakdown, recent bookings & orders.
2. **Products:** Add, edit, delete, prices, discounts, stock, specs, featured status.
3. **Categories:** Manage product categories.
4. **Inventory:** Stock management, low stock alerts, quick adjustments.
5. **Services:** Manage repair categories, turnaround times, and inspection fees.
6. **Service Bookings:** Filter by 17 statuses, search, and update status.
7. **Pickup Management:** Queue, 20 KM distance display, staff assignment, scheduling, map view.
8. **Repair Management:** Technician assignment, inspection notes, quotation builder.
9. **Product Orders:** Order statuses, packing, delivery assignment, printable invoices.
10. **Delivery Management:** Return deliveries and product orders dispatch console.
11. **Payments:** Complete payment audit trail, gateway IDs, payment types, receipts.
12. **Customers:** Customer directory, order and repair counts.
13. **Staff:** Technicians, pickup agents, delivery riders roster.
14. **Coupons:** Discount code generator and usage limits.
15. **Reviews:** Customer feedback moderation.
16. **Reports:** Financial reports with date filtering and CSV export.
17. **Website Settings:** Google Maps link, coordinates, 20 KM radius limit, pickup fee, delivery fee, gateway config.
18. **Logout:** Secure session sign out.

---

## 🛠 Tech Stack

- **Framework:** Next.js 15 (App Router, Server Components & Server Actions)
- **Language:** TypeScript
- **Styling:** Tailwind CSS with custom branding colors (Navy `#101828`, Accent Blue `#2563EB`, Highlight Amber `#F59E0B`, Light Gray `#F8FAFC`)
- **Icons:** Lucide React
- **Database:** PostgreSQL (Hosted on Neon)
- **ORM:** Prisma ORM with 26 Relational Tables
- **Authentication:** JWT with HTTP-only cookies and bcryptjs password hashing
- **Payments:** Razorpay / Cashfree with cryptographic signature verification and sandbox simulator
- **Distance Calculation:** Google Maps Routes API / Distance Matrix API with Haversine fallback

---

## 📦 Database Schema (26 Relational Tables)

1. `User` - Authentication and role-based access (ADMIN, CUSTOMER, STAFF)
2. `Admin` - Admin designations and permissions
3. `Customer` - Registered and guest customers
4. `Address` - Customer delivery and pickup addresses with GPS coordinates
5. `Staff` - Technicians, pickup agents, and delivery riders
6. `Category` - Product categories
7. `Product` - Mobile phones and accessories catalog
8. `ProductImage` - Product image gallery
9. `Inventory` - Stock adjustment ledger and audit records
10. `ServiceCategory` - Mobile repair services
11. `ServiceBooking` - Customer repair bookings (17 statuses)
12. `ServiceBookingImage` - Device condition and damage photos
13. `PickupRequest` - Doorstep collection requests
14. `RepairQuotation` - Repair estimates with parts and labour breakdown
15. `RepairQuotationItem` - Itemized quotation lines
16. `ServiceStatusHistory` - Chronological audit trail for repairs
17. `ProductOrder` - E-commerce product orders
18. `OrderItem` - Line items in orders
19. `Delivery` - Dispatch records for orders and repaired devices
20. `Payment` - Payment transactions ledger
21. `Refund` - Gateway refund records
22. `Coupon` - Discount coupon codes
23. `Review` - Customer feedback and testimonials
24. `Notification` - In-app and system alerts
25. `BusinessSettings` - Dynamic shop configuration (lat/lng, 20 KM radius, fees)
26. `AuditLog` - Security and administrative audit trail

---

## ⚡ Installation & Local Development

1. **Clone and Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   Create a `.env` file based on `.env.example`:
   ```env
   DATABASE_URL="postgresql://neondb_owner:...@ep-...tech/neondb?sslmode=require"
   AUTH_SECRET="your-32-character-secret"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   RAZORPAY_KEY_ID="rzp_test_mustafamobile"
   RAZORPAY_KEY_SECRET="rzp_secret_key_mock_2026"
   GOOGLE_MAPS_API_KEY=""
   ```

3. **Push Schema to Database:**
   ```bash
   npm run db:push
   ```

4. **Seed Database with Initial Realistic Data:**
   ```bash
   npm run db:seed
   ```

5. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

---

## 🔐 Default Admin Credentials

- **Admin Portal URL:** `http://localhost:3000/admin/login`
- **Email:** `admin@mustafamobile.com`
- **Password:** `Admin@Mustafa2026!`
- *Note: Public admin registration is disabled for security.*

---

## 💳 Payment Gateway Configuration

- In `/admin/settings`, the payment gateway can be toggled between **Sandbox / Test Simulation Mode** and **Live Mode**.
- In test mode, payments are processed with an interactive payment modal supporting UPI (Google Pay, PhonePe, Paytm, BHIM), Cards, and Net Banking with server-side HMAC-SHA256 signature verification.
- To enable live Razorpay:
  1. Add your Razorpay Key ID and Secret in `/admin/settings` or `.env`.
  2. Set webhook endpoint to `https://your-domain.com/api/payments/webhook`.

---

## 🌐 Google Maps Configuration

- In `/admin/settings`, configure your exact shop coordinates (default: Dewas `22.9654`, `76.0534`).
- Add `GOOGLE_MAPS_API_KEY` in `.env` to enable live Distance Matrix & Routes API lookups.
- When the API key is not present, the system automatically uses a geodesic road-circuity algorithm (1.32x urban multiplier) ensuring 20 KM boundary rules function reliably out-of-the-box.
