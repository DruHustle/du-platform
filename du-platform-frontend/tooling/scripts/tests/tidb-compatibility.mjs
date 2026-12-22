// Runs the database suites against a disposable local TiDB server.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const target = new URL(process.env.TIDB_TEST_URL || "http://invalid");
const database = target.pathname.slice(1);
if (target.protocol !== "mysql:" || target.hostname !== "127.0.0.1" || !/^\w+_test$/.test(database))
  throw new Error("Use a disposable 127.0.0.1 TIDB_TEST_URL ending in _test.");

const tooling = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const backend = path.resolve(tooling, "../../du-platform-backend");
const mysql = createRequire(path.join(backend, "package.json"))("mysql2/promise");
const server = new URL(target);
server.pathname = "/";

let connection;
for (let attempt = 1; !connection; attempt++) {
  try {
    connection = await mysql.createConnection(server.toString());
  } catch (error) {
    if (attempt === 60) throw error;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
}
const [[{ version }]] = await connection.query("SELECT VERSION() AS version");
if (!version.includes("TiDB")) throw new Error("TIDB_TEST_URL is not a TiDB server.");
// Suites that open their own pool get the isolation level that the app sets itself.
await connection.query("SET GLOBAL transaction_isolation='READ-COMMITTED'");
await connection.query(`DROP DATABASE IF EXISTS ${database}`);
await connection.query(`CREATE DATABASE ${database}`);
await connection.end();

const env = { ...process.env };
for (const name of ["TIDB_TEST_URL", "SHOP_TEST_DATABASE_URL", "NEWSLETTER_TEST_DATABASE_URL", "STARTUP_TEST_DATABASE_URL"])
  env[name] = target.toString();
const run = (cwd, ...args) => {
  const result = spawnSync("pnpm", ["exec", ...args], { cwd, env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
};
// One file at a time: suites change tables, which TiDB rejects while others read them.
run(backend, "vitest", "run", "--config", "vitest.config.ts", "--no-file-parallelism",
  "database.test.ts", "databaseStartup.mysql.test.ts", "databaseStartup.tidb.test.ts",
  "restockEmail.test.ts", "orderWorkflow.test.ts");
run(tooling, "tsx", "scripts/tests/shop-database.mjs");
console.log(`PASS TiDB compatibility on ${version}`);
