import type { PoolConnection } from "mysql2/promise";

/**
 * TiDB hands out AUTO_INCREMENT values in per-node batches. Queues and histories
 * here are ordered by id, so request MySQL's order. MySQL reads this as a comment.
 */
export const ORDERED_IDS = "/*T![auto_id_cache] AUTO_ID_CACHE 1 */";

// The statements are constants, so a parse error can only mean "not supported".
const unsupported = new Set(["ER_NOT_SUPPORTED_YET", "ER_PARSE_ERROR"]);

/** Start a read-only transaction. TiDB has no READ ONLY mode, so it gets a plain one. */
export async function beginReadOnly(
  connection: Pick<PoolConnection, "query">,
  consistentSnapshot = false
): Promise<void> {
  const start = "START TRANSACTION";
  const snapshot = "WITH CONSISTENT SNAPSHOT";
  try {
    await connection.query(
      consistentSnapshot ? `${start} ${snapshot}, READ ONLY` : `${start} READ ONLY`
    );
  } catch (error) {
    if (!unsupported.has(String((error as { code?: string }).code))) throw error;
    if (consistentSnapshot)
      await connection.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await connection.query(consistentSnapshot ? `${start} ${snapshot}` : start);
  }
}
