import { databaseStartupMode } from "../shared/databaseStartup";
import { isMemoryFallbackEnabled } from "../shared/databaseRuntime";
import { databaseEnvironment, databaseProvider, type DatabaseProvider } from "../shared/databaseConfig";

function hasEnv(name: string) {
  return String(process.env[name] ?? "").trim().length > 0;
}

function getEnv(name: string, fallback = "") {
  return String(process.env[name] ?? fallback).trim();
}

/** Names of settings that look like this provider's but are never read. */
function unusedDatabaseSettings(provider: DatabaseProvider) {
  const { url, prefix, ca } = databaseEnvironment[provider];
  const used = new Set<string>([
    url,
    ...["HOST", "PORT", "USER", "PASSWORD", "DATABASE"].map(key => `${prefix}_${key}`),
    `${ca}_CA_CERT`,
    `${ca}_CA_CERT_PATH`,
  ]);
  return Object.keys(process.env)
    .filter(name => name.startsWith(`${ca}_`) && !used.has(name) && hasEnv(name))
    .sort();
}

function collectDatabaseConfigErrors(errors: string[]) {
  const nodeEnv = getEnv("NODE_ENV", "development").toLowerCase();
  if (nodeEnv === "production" && !isMemoryFallbackEnabled()) {
    const provider = databaseProvider(process.env);
    const { url: urlName, prefix } = databaseEnvironment[provider];
    const hasUrl = hasEnv(urlName);
    const hasDiscreteConfig =
      hasEnv(`${prefix}_HOST`) &&
      hasEnv(`${prefix}_USER`) &&
      hasEnv(`${prefix}_DATABASE`);
    if (!hasUrl && !hasDiscreteConfig) {
      const unused = unusedDatabaseSettings(provider);
      errors.push(
        `Production requires ${urlName} or ${prefix}_HOST/${prefix}_USER/${prefix}_DATABASE.` +
          // Names only: the values can hold credentials.
          (unused.length ? ` Found ${unused.join(", ")}, which is not a name this app reads.` : "")
      );
    }
  }
}

export function validateStartupConfiguration() {
  const errors: string[] = [];
  databaseStartupMode();

  collectDatabaseConfigErrors(errors);

  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }
}
