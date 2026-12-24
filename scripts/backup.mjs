// Database backup and restore with the PostgreSQL tools (pg_dump / pg_restore must be installed).
//   npm run backup                      -> backups/mm-<date>.dump from DATABASE_URL
//   npm run backup -- restore <file>    -> into RESTORE_DATABASE_URL (use an EMPTY database)
// The dump holds customer data. Keep it private; backups/ is ignored by git.
import { execFileSync } from "child_process";
import { mkdirSync } from "fs";
import path from "path";

const [command, file] = process.argv.slice(2);
const bin = (name) => (process.env.PG_BIN ? path.join(process.env.PG_BIN, name) : name);

// Prisma adds settings to the URL that the PostgreSQL tools reject
function pgUrl(value, name) {
  if (!value) throw new Error(`${name} is not set`);
  const url = new URL(value);
  for (const p of ["schema", "pgbouncer", "connection_limit", "pool_timeout"]) url.searchParams.delete(p);
  return url.toString();
}

if (command === "restore") {
  if (!file) throw new Error("Give the backup file to restore");
  execFileSync(bin("pg_restore"), ["--no-owner", "--no-privileges", "--exit-on-error", "-d", pgUrl(process.env.RESTORE_DATABASE_URL, "RESTORE_DATABASE_URL"), file], { stdio: "inherit" });
  console.log("Restore done");
} else {
  mkdirSync("backups", { recursive: true });
  const out = path.join("backups", `mm-${new Date().toISOString().replace(/[:.]/g, "-")}.dump`);
  execFileSync(bin("pg_dump"), ["-Fc", "--no-owner", "--no-privileges", "-f", out, pgUrl(process.env.DATABASE_URL, "DATABASE_URL")], { stdio: "inherit" });
  console.log(`Saved ${out}`);
}
