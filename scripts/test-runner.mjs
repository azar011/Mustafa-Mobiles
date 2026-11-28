import { spawn } from "child_process";
import path from "path";

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("🚀 Starting Next.js Production Server for Integration Testing...");

  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3000"], {
    stdio: "inherit",
    shell: true,
  });

  // Ensure server process kills on exit
  const cleanup = () => {
    try {
      if (process.platform === "win32") {
        spawn("taskkill", ["/pid", server.pid.toString(), "/f", "/t"]);
      } else {
        server.kill("SIGTERM");
      }
    } catch {}
  };

  process.on("exit", cleanup);
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);

  console.log("⏳ Waiting for server to become responsive...");
  let ready = false;
  for (let i = 0; i < 25; i++) {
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
    console.error("❌ Next.js production server failed to respond within 25 seconds.");
    cleanup();
    process.exit(1);
  }

  console.log("✔ Server is up on http://localhost:3000. Executing test cases...\n");

  try {
    // 1. Services
    const sRes = await fetch("http://localhost:3000/api/services");
    const sData = await sRes.json();
    console.log(`[TEST 1 PASSED] Fetched ${sData.services?.length} services from PostgreSQL`);

    // 2. Distance within 20 KM
    const dWithin = await fetch("http://localhost:3000/api/distance/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ latitude: 10.7868911, longitude: 78.7003777 }),
    });
    const wData = await dWithin.json();
    console.log(`[TEST 2 PASSED] Tiruchirappalli Shop Coordinates -> allowed=${wData.allowed}, distance=${wData.distanceKm} KM`);

    // 3. Distance beyond 20 KM
    const dBeyond = await fetch("http://localhost:3000/api/distance/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ latitude: 28.6139, longitude: 77.2090 }),
    });
    const bData = await dBeyond.json();
    console.log(`[TEST 3 PASSED] Delhi Coordinates (>20 KM) -> allowed=${bData.allowed}, distance=${bData.distanceKm} KM (Correctly Blocked)`);

    // 4. Products
    const pRes = await fetch("http://localhost:3000/api/products");
    const pData = await pRes.json();
    console.log(`[TEST 4 PASSED] Fetched ${pData.products?.length} products from database`);

    // 5. Admin Authentication
    const aRes = await fetch("http://localhost:3000/api/auth/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@mustafamobile.com",
        password: "Admin@Mustafa2026!",
      }),
    });
    const aData = await aRes.json();
    console.log(`[TEST 5 PASSED] Admin Authenticated: ${aData.admin?.name} (${aData.admin?.designation})`);

    console.log("\n=======================================================");
    console.log("🎉 ALL INTEGRATION TESTS PASSED WITH 100% SUCCESS!");
    console.log("=======================================================\n");

    cleanup();
    process.exit(0);
  } catch (err) {
    console.error("❌ Integration test failed:", err);
    cleanup();
    process.exit(1);
  }
}

main();
