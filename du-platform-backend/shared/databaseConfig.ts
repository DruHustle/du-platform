import fs from "node:fs";
import type mysql from "mysql2/promise";

type Environment = Record<string, string | undefined>;

function value(env: Environment, name: string): string | undefined {
  return env[name]?.trim() || undefined;
}

export type DatabaseProvider = "aiven" | "mysql" | "tidb";

/** Environment names per provider. DATABASE_URL keeps its historical name. */
export const databaseEnvironment = {
  aiven: { url: "AIVEN_MYSQL_URL", prefix: "AIVEN_MYSQL", ca: "AIVEN", port: "3306" },
  mysql: { url: "DATABASE_URL", prefix: "MYSQL", ca: "MYSQL", port: "3306" },
  tidb: { url: "TIDB_URL", prefix: "TIDB", ca: "TIDB", port: "4000" },
} as const;

function defaultProvider(env: Environment): DatabaseProvider {
  if (value(env, "NODE_ENV")?.toLowerCase() !== "production") return "mysql";
  const aiven = value(env, "AIVEN_MYSQL_URL") || value(env, "AIVEN_MYSQL_HOST");
  const tidb = value(env, "TIDB_URL") || value(env, "TIDB_HOST");
  return tidb && !aiven ? "tidb" : "aiven";
}

export function databaseProvider(env: Environment): DatabaseProvider {
  const provider = value(env, "DATABASE_PROVIDER")?.toLowerCase() || defaultProvider(env);
  if (provider !== "aiven" && provider !== "mysql" && provider !== "tidb") {
    throw new Error("DATABASE_PROVIDER must be aiven, mysql or tidb");
  }
  return provider;
}

/** Resolve configuration without connecting or changing the selected database. */
export function databaseConnectionOptions(env: Environment): mysql.PoolOptions | null {
  const production = value(env, "NODE_ENV")?.toLowerCase() === "production";
  const provider = databaseProvider(env);
  const { url: urlName, prefix, ca: caPrefix, port: defaultPort } = databaseEnvironment[provider];
  const rawUrl = value(env, urlName);
  const host = value(env, `${prefix}_HOST`);
  const user = value(env, `${prefix}_USER`);
  const database = value(env, `${prefix}_DATABASE`);
  if (!rawUrl && (!host || !user || !database)) return null;

  let connection: mysql.PoolOptions;
  if (rawUrl) {
    let parsed: URL;
    try { parsed = new URL(rawUrl); }
    catch { throw new Error("The configured database URL is invalid"); }
    if (parsed.protocol !== "mysql:" || !parsed.hostname || !parsed.username || parsed.pathname.length < 2 || parsed.hash) {
      throw new Error("The configured database URL must be a MySQL URL with a host, user and database");
    }
    // TLS is controlled by trusted process configuration, never URL query overrides.
    for (const key of ["ssl-mode", "sslmode", "ssl"]) parsed.searchParams.delete(key);
    if (!parsed.port) parsed.port = defaultPort;
    connection = { uri: parsed.toString() };
  } else {
    const port = Number(value(env, `${prefix}_PORT`) || defaultPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("The configured MySQL port is invalid");
    connection = { host, user, database, password: value(env, `${prefix}_PASSWORD`), port };
  }

  const inlineCa = value(env, `${caPrefix}_CA_CERT`);
  const caPath = value(env, `${caPrefix}_CA_CERT_PATH`);
  let ca = inlineCa;
  if (!ca && caPath) {
    try { ca = fs.readFileSync(caPath, "utf8"); }
    catch { throw new Error(`${caPrefix}_CA_CERT_PATH cannot be read`); }
  }
  // TiDB Cloud certificates chain to a public authority that Node already trusts.
  const publicCa = production && provider === "tidb" && !ca?.trim();
  if (production && !publicCa && !ca?.trim()) {
    throw new Error(`Production database TLS requires ${caPrefix}_CA_CERT or ${caPrefix}_CA_CERT_PATH`);
  }

  // Local MySQL 8 servers have no trusted certificate. Fetching the password key
  // without TLS is acceptable only over the loopback interface.
  const address = rawUrl ? new URL(rawUrl).hostname : host;
  const localOnly = !production && !ca &&
    ["localhost", "127.0.0.1", "[::1]", "::1"].includes(address ?? "");

  return {
    ...connection,
    ...(localOnly ? { allowPublicKeyRetrieval: true } : {}),
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
    // TiDB Cloud closes idle connections, so do not keep spare ones open.
    ...(provider === "tidb" ? { maxIdle: 1, idleTimeout: 60_000 } : {}),
    ...(ca || publicCa
      ? { ssl: { rejectUnauthorized: true, verifyIdentity: true, ...(ca ? { ca } : {}) } }
      : {}),
  };
}
