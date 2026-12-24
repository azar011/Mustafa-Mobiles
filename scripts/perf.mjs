// Response times of the main pages. Usage: npm run perf -- http://localhost:3000
const base = process.argv[2] || "http://localhost:3000";
const RUNS = 40;
const PARALLEL = 8;

for (const route of ["/", "/shop", "/services", "/book-service", "/api/products"]) {
  const times = [];
  let failed = 0;
  let next = 0;
  await fetch(base + route); // warm up
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (next++ < RUNS) {
        const start = performance.now();
        const res = await fetch(base + route);
        await res.arrayBuffer();
        if (!res.ok) failed++;
        times.push(performance.now() - start);
      }
    })
  );
  times.sort((a, b) => a - b);
  const at = (q) => Math.round(times[Math.min(times.length - 1, Math.floor(times.length * q))]);
  console.log(`${route.padEnd(16)} median ${at(0.5)} ms   p95 ${at(0.95)} ms   failed ${failed}/${times.length}`);
}
