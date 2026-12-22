import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/databaseRuntime", () => ({
  isMemoryFallbackEnabled: () => false,
}));
import { validateStartupConfiguration } from "../../core/startupValidation";

describe("production startup configuration", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    for (const name of [
      "AIVEN_MYSQL_URL",
      "AIVEN_MYSQL_HOST",
      "AIVEN_MYSQL_USER",
      "AIVEN_MYSQL_DATABASE",
    ])
      vi.stubEnv(name, "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("still rejects production without a database", () => {
    expect(() => validateStartupConfiguration()).toThrow(
      "Production requires AIVEN_MYSQL_URL"
    );
  });

  it("names a misspelled database setting without showing its value", () => {
    vi.stubEnv("DATABASE_PROVIDER", "tidb");
    for (const name of ["TIDB_URL", "TIDB_HOST", "TIDB_USER", "TIDB_DATABASE"])
      vi.stubEnv(name, "");
    vi.stubEnv("TIDB_PORT", "4000");
    vi.stubEnv("TIDB_MYSQL_URL", "mysql://person:hidden-value@example.invalid/du");
    let message = "";
    try {
      validateStartupConfiguration();
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain("Production requires TIDB_URL");
    expect(message).toContain("Found TIDB_MYSQL_URL, which is not");
    expect(message).not.toContain("TIDB_PORT");
    expect(message).not.toContain("hidden-value");
  });

  it("starts with database configuration without retired provider credentials", () => {
    vi.stubEnv("AIVEN_MYSQL_URL", "mysql://example.invalid/database");
    expect(() => validateStartupConfiguration()).not.toThrow();
  });
});
