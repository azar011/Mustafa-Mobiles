// Login, access control, payment and order checks against a LOCAL server with a seeded test database.
// It creates orders, users and coupons, so it refuses to run against anything but localhost.
// Usage: ADMIN_PASSWORD=... RAZORPAY_KEY_SECRET=... npm test [-- http://localhost:3000]
import crypto from "crypto";
const base = process.argv[2] || "http://localhost:3000";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("Tests only run against localhost");
const { ADMIN_PASSWORD, RAZORPAY_KEY_SECRET } = process.env;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@mustafamobile.com";
if (!ADMIN_PASSWORD || !RAZORPAY_KEY_SECRET) throw new Error("Set ADMIN_PASSWORD and RAZORPAY_KEY_SECRET (the same values the server uses)");
let failed = 0;
const check = (name, ok, got) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  (got ${got})`);
};
const call = async (path, opts = {}) => {
  const res = await fetch(base + path, {
    method: opts.method || "GET",
    headers: { "Content-Type": "application/json", ...(opts.cookie ? { Cookie: opts.cookie } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  return { status: res.status, cookie: res.headers.get("set-cookie"), data: await res.json().catch(() => null) };
};

// 1. Admin APIs without any login must be refused
for (const p of ["/api/payments", "/api/admin/overview", "/api/admin/reports", "/api/admin/reset-data",
  "/api/auth/admin/me", "/api/staff?x=1", "/api/pickup-delivery"]) {
  if (p.startsWith("/api/staff")) continue; // staff GET is checked under item 3
  const r = await call(p);
  check(`no login -> ${p}`, r.status === 401, r.status);
}
let r = await call("/api/settings", { method: "PUT", body: {} });
check("no login -> PUT /api/settings", r.status === 401, r.status);

// 2. A real admin login must still work
r = await call("/api/auth/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
check("admin password login", r.status === 200, r.status);
const cookie = (r.cookie || "").split(";")[0];
for (const p of ["/api/payments", "/api/admin/overview", "/api/auth/admin/me"]) {
  const a = await call(p, { cookie });
  check(`logged in -> ${p}`, a.status === 200, a.status);
}

// A customer session token must not work as an admin token
const cust = await call("/api/auth/customer/login", { method: "POST", body: { phone: "9000000002", name: "Normal Customer", mode: "SIGNUP", pin: "4321" } });
const custToken = (cust.cookie || "").split(";")[0].split("=")[1];
const esc = await call("/api/payments", { cookie: `mm_admin_token=${custToken}` });
check("customer token used as admin token", esc.status === 401, esc.status);

// An admin token forged with the old public default secret must not work
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ userId: "x", role: "ADMIN" })}`;
const sigF = crypto.createHmac("sha256", "mustafa-mobile-super-secret-key-production-2026").update(body).digest("base64url");
const fa = await call("/api/payments", { cookie: `mm_admin_token=${body}.${sigF}` });
check("admin token forged with default secret", fa.status === 401, fa.status);

// 3. Fake payments must be refused
const products = await call("/api/products");
const product = products.data.products.find((p) => p.stock > 0);
const newOrder = async () =>
  (await call("/api/orders", { method: "POST", body: { customerName: "Test User", customerPhone: "9000000001", deliveryType: "STORE_PICKUP", items: [{ productId: product.id, quantity: 1 }] } })).data.paymentOrder;

for (const [label, pay, sig] of [
  ["mock_sig_ signature", "pay_abc", "mock_sig_abc"],
  ["pay_sim_ payment id", "pay_sim_abc", "anything"],
  ["random signature", "pay_abc", "deadbeef"],
]) {
  const o = await newOrder();
  const v = await call("/api/payments/verify", { method: "POST", body: { gatewayOrderId: o.gatewayOrderId, gatewayPaymentId: pay, gatewaySignature: sig } });
  check(`fake payment: ${label}`, v.status === 400, v.status);
}

// 4. A signature made with the well-known default secret must be refused
const o = await newOrder();
const forged = crypto.createHmac("sha256", "rzp_secret_key_mock_2026").update(`${o.gatewayOrderId}|pay_x`).digest("hex");
const v = await call("/api/payments/verify", { method: "POST", body: { gatewayOrderId: o.gatewayOrderId, gatewayPaymentId: "pay_x", gatewaySignature: forged } });
check("fake payment: signed with public default secret", v.status === 400, v.status);

// 5. A correctly signed payment must still be accepted
const g = await newOrder();
const good = crypto.createHmac("sha256", RAZORPAY_KEY_SECRET).update(`${g.gatewayOrderId}|pay_ok`).digest("hex");
const ok = await call("/api/payments/verify", { method: "POST", body: { gatewayOrderId: g.gatewayOrderId, gatewayPaymentId: "pay_ok", gatewaySignature: good } });
check("genuine signature accepted", ok.status === 200, ok.status);

// 6. Customer data
for (const path of ["/api/bookings", "/api/orders", "/api/staff", "/api/coupons", "/api/orders/anything", "/api/bookings/anything"]) {
  const x = await call(path); check(`stranger -> GET ${path}`, x.status === 401, x.status);
  const y = await call(path, { cookie: `mm_customer_token=${custToken}` }); check(`customer -> GET ${path}`, y.status === 401, y.status);
}
for (const path of ["/api/bookings", "/api/orders", "/api/staff", "/api/coupons"]) {
  const x = await call(path, { cookie }); check(`admin -> GET ${path}`, x.status === 200, x.status);
}
let x = await call("/api/coupons?code=WELCOME50"); check("public single coupon lookup", x.status === 200, x.status);
x = await call("/api/reviews"); check("public reviews carry no phone", x.status === 200 && x.data.reviews.length > 0 && !JSON.stringify(x.data).includes('"phone"'), x.status);

const victim = await call("/api/auth/customer/login", { method: "POST", body: { phone: "9000000003", name: "Victim Person", mode: "SIGNUP", pin: "4321" } });
const vid = victim.data.customer.id;
const other = `mm_customer_token=${custToken}`;
x = await call(`/api/notifications?customerId=${vid}`); check("stranger cannot read notifications by id", x.data.notifications.length === 0, x.data.notifications.length);
x = await call("/api/notifications?phone=9000000001"); check("stranger cannot read notifications by phone", x.data.notifications.length === 0, x.data.notifications.length);
x = await call("/api/notifications", { method: "PATCH", body: { customerId: vid, markAllRead: true } }); check("stranger cannot mark notifications", x.status === 401, x.status);

const mk = await call("/api/orders", { method: "POST", body: { customerName: "Owner Person", customerPhone: "9000000007", deliveryType: "STORE_PICKUP", items: [{ productId: product.id, quantity: 1 }] } });
const oid = mk.data.order.id, onum = mk.data.order.orderNumber;
x = await call(`/api/orders/${oid}/cancel`, { method: "POST", body: { phone: "7" } }); check("cancel with 1 digit refused", x.status === 401, x.status);
x = await call(`/api/orders/${oid}/cancel`, { method: "POST", body: {}, cookie: other }); check("cancel by another customer refused", x.status === 401, x.status);
x = await call(`/api/orders/track?orderNumber=${onum}&phone=7`); check("track order with 1 digit refused", x.status === 400, x.status);
x = await call(`/api/orders/track?orderNumber=${onum}&phone=9000000007`); check("track order with full phone", x.status === 200, x.status);
x = await call(`/api/orders/${oid}/cancel`, { method: "POST", body: { phone: "9000000007" } }); check("cancel by owner works", x.status === 200, x.status);

const services = await call("/api/services");
const list = services.data.services || services.data.categories;
const bk = await call("/api/bookings", { method: "POST", body: { customerName: "Owner Person", customerPhone: "9000000007", serviceCategoryId: list[0].id, brand: "Test", doorNo: "1", area: "Subramaniyapuram", city: "Tiruchirappalli", pincode: "620020", latitude: 10.7905, longitude: 78.7047, hasGps: true } });
check("public booking still works", bk.status === 200, bk.status);
const bid = bk.data.booking?.id;
x = await call(`/api/bookings/${bid}/payment`, { method: "POST", body: { type: "PICKUP_FEE" } }); check("stranger cannot start booking payment", x.status === 401, x.status);
x = await call(`/api/bookings/${bid}/payment`, { method: "POST", body: { type: "PICKUP_FEE", phone: "9000000007" } }); check("owner can start booking payment", x.status === 200, x.status);
await call(`/api/bookings/${bid}/quotation`, { method: "POST", cookie, body: { items: [{ description: "Screen", quantity: 1, unitPrice: 500, itemType: "PART" }] } });
x = await call(`/api/bookings/${bid}/quotation`, { method: "PATCH", body: { approved: false } }); check("stranger cannot decide quotation", x.status === 401, x.status);
x = await call(`/api/bookings/${bid}/quotation`, { method: "PATCH", body: { approved: true, phone: "9000000007" } }); check("owner can approve quotation", x.status === 200, x.status);

// 7. Secrets
x = await call("/api/settings"); check("public settings: no secrets or bank numbers", !/KeySecret|SecretKey|bankAccountNumber|bankIfsc/.test(JSON.stringify(x.data)), x.status);
x = await call("/api/settings", { cookie }); check("admin settings: no gateway secrets", !/KeySecret|SecretKey/.test(JSON.stringify(x.data)) && "bankAccountNumber" in x.data.settings, x.status);
x = await call("/api/auth/otp/send", { method: "POST", body: { phone: "9000000001" } }); check("unused OTP endpoint removed", x.status === 404, x.status);

// 9. UPI + UTR flow
const submit = (o, utr) => call("/api/payments/submit-utr", { method: "POST", body: { gatewayOrderId: o, utr } });
const order = async () => (await call("/api/orders", { method: "POST", body: { customerName: "Upi Buyer", customerPhone: "9000000009", deliveryType: "STORE_PICKUP", items: [{ productId: product.id, quantity: 1 }] } })).data;
const ref = () => String(Math.floor(1e11 + Math.random() * 8e11));
const track = async (n) => (await call(`/api/orders/track?orderNumber=${n}&phone=9000000009`)).data.order;
const review = (id, action, c) => call(`/api/payments/${id}/review`, { method: "POST", cookie: c, body: { action } });

const o1 = await order(), o2 = await order(), utr1 = ref();
let u = await submit(o1.paymentOrder.gatewayOrderId, "123"); check("short UTR refused", u.status === 400, u.status);
u = await submit(o1.paymentOrder.gatewayOrderId, utr1); check("UTR accepted", u.status === 200, u.status);
let t = await track(o1.order.orderNumber); check("UTR alone does not mark paid", t.status === "PENDING_PAYMENT" && t.payments[0].status === "PENDING", t.status);
u = await submit(o2.paymentOrder.gatewayOrderId, utr1); check("same UTR on another order refused", u.status === 409, u.status);
let rv = await review(o1.paymentOrder.paymentId, "approve"); check("stranger cannot approve", rv.status === 401, rv.status);
rv = await review(o2.paymentOrder.paymentId, "approve", cookie); check("cannot approve without a UTR", rv.status === 409, rv.status);
rv = await review(o1.paymentOrder.paymentId, "approve", cookie); check("admin approves", rv.status === 200, rv.status);
t = await track(o1.order.orderNumber); check("approved -> order paid", t.status === "PAYMENT_COMPLETED" && t.payments[0].status === "SUCCESS", t.status);
rv = await review(o1.paymentOrder.paymentId, "approve", cookie); check("cannot approve twice", rv.status === 409, rv.status);
const utr2 = ref();
await submit(o2.paymentOrder.gatewayOrderId, utr2);
rv = await review(o2.paymentOrder.paymentId, "reject", cookie); check("admin rejects", rv.status === 200, rv.status);
t = await track(o2.order.orderNumber); check("rejected -> not paid", t.status === "PENDING_PAYMENT" && t.payments[0].status === "FAILED", t.status);

// booking pickup fee
const bk2 = await call("/api/bookings", { method: "POST", body: { customerName: "Upi Buyer", customerPhone: "9000000009", serviceCategoryId: list[0].id, brand: "Test", doorNo: "2", area: "Subramaniyapuram", city: "Tiruchirappalli", pincode: "620020", latitude: 10.7905, longitude: 78.7047, hasGps: true } });
const pay = () => call(`/api/bookings/${bk2.data.booking.id}/payment`, { method: "POST", body: { type: "PICKUP_FEE", phone: "9000000009" } });
const po = (await pay()).data.paymentOrder;
await submit(po.gatewayOrderId, ref());
let again = await pay(); check("no second payment while verifying", again.status === 409, again.status);
await review(po.paymentId, "approve", cookie);
const b3 = (await call(`/api/bookings/${bk2.data.booking.id}`, { cookie })).data.booking;
check("approved pickup fee marked paid", b3.pickupFeePaid === true, b3.pickupFeePaid);

// 10. Order bugs
const p2 = products.data.products.filter((p) => p.stock > 0 && p.id !== product.id)[0];
const place = (items, extra = {}) => call("/api/orders", { method: "POST", body: { customerName: "Stock Buyer", customerPhone: "9000000021", deliveryType: "STORE_PICKUP", items, ...extra } });
for (const q of [0, -3, 1.5, "2"]) {
  const bad = await place([{ productId: p2.id, quantity: q }]); check(`quantity ${JSON.stringify(q)} refused`, bad.status === 400, bad.status);
}
const code = "ONCE" + Date.now().toString().slice(-6);
await call("/api/coupons", { method: "POST", cookie, body: { code, discountType: "FIXED", discountValue: 10, endDate: "2030-01-01", usageLimit: 1 } });
const c1 = await place([{ productId: p2.id, quantity: 1 }], { couponCode: code });
check("coupon applies", c1.data.order.discount === 10, c1.data.order.discount);
const c2 = await place([{ productId: p2.id, quantity: 1 }], { couponCode: code });
check("unpaid order does not use up coupon", c2.data.order.discount === 10, c2.data.order.discount);
await submit(c1.data.paymentOrder.gatewayOrderId, ref()); await review(c1.data.paymentOrder.paymentId, "approve", cookie);
const c3 = await place([{ productId: p2.id, quantity: 1 }], { couponCode: code });
check("coupon limit enforced after payment", c3.data.order.discount === 0, c3.data.order.discount);
let cc = await call(`/api/coupons?code=${code}`); check("used up coupon not offered", cc.status === 404, cc.status);

const stockNow = async () => (await call(`/api/products/${p2.id}`)).data.product.stock;
const left = await stockNow(); console.log("      stock now", left);
const all = await place([{ productId: p2.id, quantity: left - 1 }]);
await submit(all.data.paymentOrder.gatewayOrderId, ref()); await review(all.data.paymentOrder.paymentId, "approve", cookie);
const extra = await place([{ productId: p2.id, quantity: 1 }]); check("paid units are held, cannot be sold twice", extra.status === 400, extra.status);
const confirm = (id) => call(`/api/orders/${id}`, { method: "PATCH", cookie, body: { status: "ORDER_CONFIRMED" } });
let cf = await confirm(c2.data.order.id); check("confirm with stock works", cf.status === 200, cf.status);
cf = await confirm(all.data.order.id); check("confirm uses up the last units", cf.status === 200 && (await stockNow()) === 0, cf.status);
cf = await confirm(c1.data.order.id); check("confirm without stock refused", cf.status === 409, cf.status);

// refunds need a real reference and a real payment
const refund = (id, b) => call(`/api/orders/${id}/refund`, { method: "POST", cookie, body: b });
let rf = await refund(c1.data.order.id, {}); check("refund without reference refused", rf.status === 400, rf.status);
rf = await refund(c3.data.order.id, { refId: "123456789012" }); check("refund of unpaid order refused", rf.status === 409, rf.status);
await call(`/api/orders/${c1.data.order.id}`, { method: "PATCH", cookie, body: { status: "CANCELLED" } });
rf = await refund(c1.data.order.id, { refId: "123456789012" }); check("refund with reference works", rf.status === 200, rf.status);

// 11. Phone + PIN
const num = "9" + String(Date.now()).slice(-9);
const login = (body) => call("/api/auth/customer/login", { method: "POST", body: { phone: num, ...body } });
let l = await login({ mode: "SIGNUP", name: "Pin User" }); check("signup without PIN refused", l.status === 400, l.status);
l = await login({ mode: "SIGNUP", name: "Pin User", pin: "12" }); check("short PIN refused", l.status === 400, l.status);
l = await login({ mode: "SIGNIN", pin: "1234" }); check("unknown number cannot sign in", l.status === 401, l.status);
l = await login({ mode: "SIGNUP", name: "Pin User", pin: "246810" }); check("signup with PIN", l.status === 200, l.status);
l = await login({ mode: "SIGNUP", name: "Intruder", pin: "1111" }); check("second signup cannot replace PIN", l.status === 409, l.status);
l = await login({ mode: "AUTO" }); check("phone alone no longer signs in", l.status === 400, l.status);
l = await login({ mode: "SIGNIN", pin: "246810" }); check("right PIN signs in", l.status === 200, l.status);
const mine = `mm_customer_token=${(l.cookie || "").split(";")[0].split("=")[1]}`;
await call("/api/auth/customer/update", { method: "PATCH", cookie: mine, body: { name: "Pin User", phone: "9000000007" } });
const me = await call("/api/auth/customer/me", { cookie: mine }); check("phone cannot be changed to another number", me.data.customer.phone === num, me.data.customer.phone);
const wrong = []; for (let i = 0; i < 7; i++) wrong.push((await login({ mode: "SIGNIN", pin: "0000" })).status);
check("PIN guessing blocked after 5", wrong.join() === "401,401,401,401,401,429,429", wrong.join());
let rp = await call("/api/admin/reset-pin", { method: "POST", body: { phone: num } }); check("stranger cannot reset PIN", rp.status === 401, rp.status);
const reset = await call("/api/admin/reset-pin", { method: "POST", cookie, body: { phone: num } });
const oldMe = await call("/api/auth/customer/me", { cookie: mine }); check("PIN reset signs out older sessions", me.data.customer && oldMe.data.customer === null, oldMe.status);
l = await login({ mode: "SIGNIN", pin: "246810" }); check("old PIN dead after reset", l.status === 401, l.status);
l = await login({ mode: "SIGNUP", name: "Intruder", pin: "1111" }); check("reset account cannot be claimed", l.status === 409, l.status);
l = await login({ mode: "SIGNIN", pin: reset.data.pin }); check("temporary PIN signs in", l.status === 200, l.status);
const newMe = await call("/api/auth/customer/me", { cookie: (l.cookie || "").split(";")[0] }); check("session after reset works", newMe.data.customer?.phone === num, newMe.status);

// a new account must not inherit guest orders placed with that number
const gnum = "8" + String(Date.now()).slice(-9);
await call("/api/orders", { method: "POST", body: { customerName: "Real Owner", customerPhone: gnum, deliveryType: "STORE_PICKUP", items: [{ productId: product.id, quantity: 1 }] } });
const sq = await call("/api/auth/customer/login", { method: "POST", body: { phone: gnum, name: "Someone Else", mode: "SIGNUP", pin: "1357" } });
const sqMe = await call("/api/auth/customer/me", { cookie: (sq.cookie || "").split(";")[0] });
check("new account does not get earlier guest orders", sqMe.data.customer.productOrders.length === 0, sqMe.data.customer?.productOrders?.length);

// 8. Fake Google login is gone, and guessing is limited
let g2 = await fetch(base + "/api/auth/customer/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "a@b.com" }) });
check("fake google login removed", g2.status === 404, g2.status);
const tries = [];
for (let i = 0; i < 7; i++) tries.push((await call("/api/auth/admin/login", { method: "POST", body: { email: ADMIN_EMAIL, password: "wrong" } })).status);
check("admin password guessing blocked after 5", tries.join() === "401,401,401,401,401,429,429", tries.join());
// 12. Bad input must be refused with a 4xx, never accepted and never a 500
const bad = async (name, path, body, opts = {}) => {
  const res = await call(path, { method: opts.method || "POST", body, cookie: opts.cookie });
  check(`refused: ${name}`, res.status >= 400 && res.status < 500, res.status);
};
const admin = { cookie };
const cat = (await call("/api/categories")).data.categories[0];
const prod = { name: "Edge Phone", sku: "EDGE-" + Date.now(), brand: "Test", description: "d", sellingPrice: 100, originalPrice: 120, stock: 5, categoryId: cat.id };
await bad("negative price", "/api/products", { ...prod, sellingPrice: -5 }, admin);
await bad("price as text", "/api/products", { ...prod, sellingPrice: "abc" }, admin);
await bad("negative stock", "/api/products", { ...prod, stock: -1 }, admin);
await bad("MRP below selling price", "/api/products", { ...prod, originalPrice: 50 }, admin);
await bad("name is a number", "/api/products", { ...prod, name: 5 }, admin);
await bad("javascript: image link", "/api/products", { ...prod, imageUrl: "javascript:alert(1)" }, admin);
await bad("unknown product category", "/api/products", { ...prod, categoryId: "nope" }, admin);
const made = await call("/api/products", { method: "POST", cookie, body: prod });
check("valid product created", made.status === 200, made.status);
const pid = made.data.product?.id;
await bad("duplicate SKU", "/api/products", prod, admin);
await bad("edit to negative stock", `/api/products/${pid}`, { stock: -4 }, { ...admin, method: "PUT" });
await bad("edit to empty name", `/api/products/${pid}`, { name: "  " }, { ...admin, method: "PUT" });
x = await call(`/api/products/${pid}`, { method: "PUT", cookie, body: { stock: 9 } }); check("stock update works", x.status === 200 && x.data.product.stock === 9, x.status);
await call(`/api/products/${pid}`, { method: "DELETE", cookie });
x = await call(`/api/products/${pid}`); check("removed product hidden from public", x.status === 404, x.status);
await bad("delete unknown product", "/api/products/nope", undefined, { ...admin, method: "DELETE" });

const cname = "Edge " + Date.now();
x = await call("/api/categories", { method: "POST", cookie, body: { name: cname } }); check("category created", x.status === 200, x.status);
await bad("duplicate category", "/api/categories", { name: cname }, admin);
await bad("symbols-only category", "/api/categories", { name: "@@@" }, admin);

x = await call("/api/services", { method: "POST", cookie, body: { name: "Edge Service", description: "d" } }); check("service created", x.status === 200, x.status);
const sid = x.data.service?.id;
await bad("negative inspection fee", `/api/services/${sid}`, { baseInspectionFee: -1 }, { ...admin, method: "PUT" });
x = await call(`/api/services/${sid}`, { method: "PUT", cookie, body: { isActive: false } }); check("service hide works", x.status === 200, x.status);
x = await call(`/api/services/${sid}`, { method: "DELETE", cookie }); check("service delete works", x.status === 200, x.status);

const coup = { code: "EDGE" + Date.now().toString().slice(-6), discountType: "PERCENTAGE", discountValue: 10, endDate: "2030-01-01" };
await bad("discount over 100%", "/api/coupons", { ...coup, discountValue: 150 }, admin);
await bad("negative discount", "/api/coupons", { ...coup, discountValue: -10 }, admin);
await bad("past end date", "/api/coupons", { ...coup, endDate: "2020-01-01" }, admin);
await bad("nonsense end date", "/api/coupons", { ...coup, endDate: "soon" }, admin);
x = await call("/api/coupons", { method: "POST", cookie, body: coup }); check("coupon created", x.status === 200, x.status);
await bad("duplicate coupon", "/api/coupons", coup, admin);

const sphone = "7" + String(Date.now()).slice(-9);
await bad("staff with letters as phone", "/api/staff", { name: "A", phone: "abc", role: "TECHNICIAN" }, admin);
await bad("unknown staff role", "/api/staff", { name: "A", phone: sphone, role: "BOSS" }, admin);
x = await call("/api/staff", { method: "POST", cookie, body: { name: "Edge Staff", phone: sphone, role: "TECHNICIAN" } }); check("staff created", x.status === 200, x.status);
await bad("duplicate staff phone", "/api/staff", { name: "B", phone: sphone, role: "TECHNICIAN" }, admin);

const put = { ...admin, method: "PUT" };
await bad("negative pickup fee", "/api/settings", { pickupFee: -1 }, put);
await bad("zero service radius", "/api/settings", { maxServiceRadiusKm: 0 }, put);
await bad("latitude out of range", "/api/settings", { latitude: 200 }, put);
await bad("empty shop name", "/api/settings", { shopName: "" }, put);
await bad("broken UPI ID", "/api/settings", { businessUpiId: "nobank" }, put);

const rv1 = { name: "Edge Reviewer", phone: "9876500001", rating: 5, comment: "Good" };
await bad("rating 9", "/api/reviews", { ...rv1, rating: 9 });
await bad("phone as number", "/api/reviews", { ...rv1, phone: 98765 });
await bad("huge review", "/api/reviews", { ...rv1, comment: "a".repeat(5000) });

const ok1 = { customerName: "Edge Buyer", customerPhone: "9876500002", deliveryType: "STORE_PICKUP", items: [{ productId: product.id, quantity: 1 }] };
await bad("order without delivery type", "/api/orders", { ...ok1, deliveryType: undefined });
await bad("order with wrong delivery type", "/api/orders", { ...ok1, deliveryType: "delivery" });
await bad("order with letters as phone", "/api/orders", { ...ok1, customerPhone: "abcdefghij" });
await bad("order name is an object", "/api/orders", { ...ok1, customerName: { a: 1 } });
await bad("home delivery without address", "/api/orders", { ...ok1, deliveryType: "DELIVERY" });
await bad("quantity 100000", "/api/orders", { ...ok1, items: [{ productId: product.id, quantity: 100000 }] });
const okb = { customerName: "Edge Buyer", customerPhone: "9876500002", serviceCategoryId: list[0].id, brand: "Test", doorNo: "3", area: "Subramaniyapuram", city: "Tiruchirappalli", pincode: "620020" };
await bad("booking with bad pincode", "/api/bookings", { ...okb, pincode: "12" });
await bad("booking with unknown service", "/api/bookings", { ...okb, serviceCategoryId: "nope" });
await bad("booking with short phone", "/api/bookings", { ...okb, customerPhone: "12345" });
await bad("broken JSON body", "/api/bookings", "not an object");

// state rules
const eb = await call("/api/bookings", { method: "POST", body: okb }); check("edge booking created", eb.status === 200, eb.status);
const ebid = eb.data.booking?.id, q = `/api/bookings/${ebid}/quotation`;
const patch = (body) => call(`/api/bookings/${ebid}`, { method: "PATCH", cookie, body });
await bad("unknown booking status", `/api/bookings/${ebid}`, { status: "FLYING" }, { ...admin, method: "PATCH" });
await bad("negative quote price", q, { items: [{ description: "x", quantity: 1, unitPrice: -5 }] }, admin);
await bad("empty quote", q, { items: [] }, admin);
await call(q, { method: "POST", cookie, body: { items: [{ description: "Screen", quantity: 1, unitPrice: 500 }] } });
await bad("pay before approving", `/api/bookings/${ebid}/payment`, { phone: "9876500002" });
x = await call(q, { method: "PATCH", body: { approved: false, phone: "9876500002" } }); check("quotation declined", x.status === 200, x.status);
await bad("change decision after declining", q, { approved: true, phone: "9876500002" }, { method: "PATCH" });
x = await patch({ status: "DELIVERED" }); check("booking delivered", x.status === 200, x.status);
await bad("reopen delivered booking", `/api/bookings/${ebid}`, { status: "PICKUP_ASSIGNED" }, { ...admin, method: "PATCH" });
await bad("quote a delivered booking", q, { items: [{ description: "x", quantity: 1, unitPrice: 5 }] }, admin);

const eo = await call("/api/orders", { method: "POST", body: ok1 }); check("edge order created", eo.status === 200, eo.status);
const eoid = eo.data.order?.id, st = (status) => call(`/api/orders/${eoid}`, { method: "PATCH", cookie, body: { status } });
await bad("unknown order status", `/api/orders/${eoid}`, { status: "SHIPPED" }, { ...admin, method: "PATCH" });
const before = (await call(`/api/products/${product.id}`)).data.product.stock;
x = await st("DELIVERED"); check("direct deliver works", x.status === 200, x.status);
let now = (await call(`/api/products/${product.id}`)).data.product.stock; check("skipping confirm still reduces stock", now === before - 1, now);
x = await st("CANCELLED"); check("return of delivered order", x.status === 200, x.status);
now = (await call(`/api/products/${product.id}`)).data.product.stock; check("return restores stock once", now === before, now);
await bad("reopen cancelled order", `/api/orders/${eoid}`, { status: "ORDER_CONFIRMED" }, { ...admin, method: "PATCH" });

const po2 = await call("/api/orders", { method: "POST", body: ok1 });
await submit(po2.data.paymentOrder.gatewayOrderId, ref()); await review(po2.data.paymentOrder.paymentId, "approve", cookie);
const rid = `/api/orders/${po2.data.order.id}`;
await bad("refund a live order", `${rid}/refund`, { refId: "123456789012" }, admin);
await bad("cancel with malformed UPI ID", `${rid}/cancel`, { phone: "9876500002", customerUpiId: "not-a-upi" });
await call(`${rid}/cancel`, { method: "POST", body: { phone: "9876500002" } });
x = await call(rid, { cookie }); check("refund UPI ID is never guessed from the phone", x.status === 200 && !JSON.stringify(x.data).includes("@upi"), x.status);
await bad("cancel twice", `${rid}/cancel`, { phone: "9876500002" });
await bad("refund more than paid", `${rid}/refund`, { refId: "123456789012", amount: 10000000 }, admin);
await bad("negative refund", `${rid}/refund`, { refId: "123456789012", amount: -5 }, admin);
x = await call(`${rid}/refund`, { method: "POST", cookie, body: { refId: "123456789012" } }); check("full refund works", x.status === 200, x.status);
await bad("refund twice", `${rid}/refund`, { refId: "999999999999" }, admin);

x = await call("/api/health"); check("health check answers", x.status === 200 && x.data.status === "ok", x.status);
const head = await fetch(base + "/");
check("security headers present", head.headers.get("x-frame-options") === "DENY" && head.headers.get("x-content-type-options") === "nosniff" && !head.headers.get("x-powered-by"), head.headers.get("x-frame-options"));

console.log(failed ? `\n${failed} FAILED` : "\nALL PASSED");
process.exit(failed ? 1 : 0);
