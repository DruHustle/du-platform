import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";

const url = process.env.TIDB_TEST_URL;
describe.skipIf(!url)("production startup with TIDB_ settings", () => {
  const database = `du_tidb_${crypto.randomBytes(6).toString("hex")}`;
  let owner: Pool;
  let application: Pool | null;

  beforeAll(async () => {
    const parsed = new URL(url!);
    if (parsed.hostname !== "127.0.0.1") throw new Error("Use a disposable loopback TiDB");
    owner = mysql.createPool(url!);
    await owner.query(`CREATE DATABASE ${mysql.escapeId(database)}`);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("DATABASE_PROVIDER", "tidb");
    vi.stubEnv("TIDB_HOST", parsed.hostname);
    vi.stubEnv("TIDB_PORT", parsed.port || "4000");
    vi.stubEnv("TIDB_USER", parsed.username);
    vi.stubEnv("TIDB_PASSWORD", parsed.password);
    vi.stubEnv("TIDB_DATABASE", database);
    vi.stubEnv("DATABASE_STARTUP_MODE", "initialize");
    vi.stubEnv("ADMIN_EMAILS", "");
    vi.stubEnv("FROM_EMAIL", "");
    vi.resetModules();
    application = (await import("../../shared/databaseRuntime")).db;
    await (await import("../../db")).initializeDatabase();
  }, 60_000);

  afterAll(async () => {
    if (application) await application.end();
    await owner.query(`DROP DATABASE IF EXISTS ${mysql.escapeId(database)}`);
    await owner.end();
    vi.unstubAllEnvs();
  });

  it("creates the schema and catalogue, then passes verify-only startup", async () => {
    const [[{ total }]] = await application!.query<RowDataPacket[]>("SELECT COUNT(*) AS total FROM shop_products");
    expect(Number(total)).toBeGreaterThan(0);
    vi.stubEnv("DATABASE_STARTUP_MODE", "verify");
    await (await import("../../db")).initializeDatabase();
  });

  it("sees what the previous lock holder committed once a row lock is granted", async () => {
    const holder = await application!.getConnection();
    const waiter = await application!.getConnection();
    try {
      await holder.beginTransaction();
      const [[product]] = await holder.query<RowDataPacket[]>("SELECT id FROM shop_products ORDER BY id LIMIT 1 FOR UPDATE");
      await waiter.beginTransaction();
      const locked = waiter.query("SELECT id FROM shop_products WHERE id=? FOR UPDATE", [product.id]);
      await holder.query("INSERT INTO admin_settings (key_name,value_text) VALUES ('lock_fixture','committed')");
      await holder.commit();
      await locked;
      const [rows] = await waiter.query<RowDataPacket[]>("SELECT value_text FROM admin_settings WHERE key_name='lock_fixture'");
      expect(rows).toHaveLength(1);
      await waiter.rollback();
    } finally {
      holder.release();
      waiter.release();
    }
  });

  it("creates every id-ordered table with MySQL-compatible id allocation", async () => {
    const [tables] = await owner.query<RowDataPacket[]>(
      "SELECT DISTINCT table_name AS name FROM information_schema.columns WHERE table_schema=? AND extra LIKE '%auto_increment%'",
      [database]
    );
    expect(tables.length).toBeGreaterThan(10);
    for (const { name } of tables) {
      const [[row]] = await owner.query<RowDataPacket[]>(`SHOW CREATE TABLE ${mysql.escapeId(database)}.${mysql.escapeId(name)}`);
      expect(row["Create Table"], name).toContain("AUTO_ID_CACHE=1");
    }
  });
});
