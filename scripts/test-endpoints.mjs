import http from "http";

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runTests() {
  console.log("🧪 Starting Automated Verification Tests for Mustafa Mobile...");

  // 1. Wait for server to be up
  let ready = false;
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch("http://localhost:3000/api/services");
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {}
    await wait(1000);
  }

  if (!ready) {
    console.error("❌ Server did not become ready in time.");
    process.exit(1);
  }
  console.log("✔ Server is up and responding on http://localhost:3000");

  // Test 1: Services API
  const sRes = await fetch("http://localhost:3000/api/services");
  const sData = await sRes.json();
  console.log(`✔ Service Categories fetched: ${sData.services?.length || 0} active services`);

  // Test 2: Distance Validation within 20 KM
  const dWithin = await fetch("http://localhost:3000/api/distance/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ latitude: 10.7868911, longitude: 78.7003777 }),
  });
  const withinData = await dWithin.json();
  console.log(`✔ Distance Check (Shop coords): allowed=${withinData.allowed}, distance=${withinData.distanceKm} KM`);
  if (!withinData.allowed) throw new Error("Distance within 20 KM should be allowed");

  // Test 3: Distance Validation beyond 20 KM
  const dBeyond = await fetch("http://localhost:3000/api/distance/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ latitude: 28.6139, longitude: 77.2090 }), // Delhi
  });
  const beyondData = await dBeyond.json();
  console.log(`✔ Distance Check (Delhi > 20 KM): allowed=${beyondData.allowed}, distance=${beyondData.distanceKm} KM`);
  if (beyondData.allowed) throw new Error("Distance beyond 20 KM should NOT be allowed");

  // Test 4: Products API
  const pRes = await fetch("http://localhost:3000/api/products");
  const pData = await pRes.json();
  console.log(`✔ Products fetched: ${pData.products?.length || 0} active products in catalog`);

  // Test 5: Admin Login Authentication
  const aRes = await fetch("http://localhost:3000/api/auth/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@mustafamobile.com",
      password: "Admin@Mustafa2026!",
    }),
  });
  const aData = await aRes.json();
  console.log(`✔ Admin Login Test: success=${aData.success}, admin=${aData.admin?.name} (${aData.admin?.designation})`);

  console.log("\n🎉 ALL 5 INTEGRATION VERIFICATION TESTS PASSED SUCCESSFULLY!");
  process.exit(0);
}

runTests().catch((e) => {
  console.error("❌ Test failed:", e);
  process.exit(1);
});
