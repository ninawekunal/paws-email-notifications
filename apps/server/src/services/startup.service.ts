import type { AppConfig, AppLogger } from "../shared/types/index.js";
import { createDbPool } from "../db/client.js";
import { logErrorContext } from "./logger.service.js";

const requiredTables = [
  "animals",
  "animal_snapshots",
  "subscribers",
  "subscriptions",
  "scraper_rules",
  "animal_events",
  "notification_deliveries",
] as const;

export async function runStartupDependencyChecks(
  appConfig: AppConfig,
  logger: AppLogger,
) {
  logger.info("startup.dependency_check.started", "Running server dependency checks.", {
    requiredTables,
  });

  const pool = createDbPool(appConfig);

  try {
    await pool.query("select 1");
    logger.info("startup.dependency_check.database_connected", "Postgres connection verified.");

    const extensionResult = await pool.query<{ extname: string }>(
      "select extname from pg_extension where extname = 'pgcrypto' limit 1",
    );

    if (extensionResult.rowCount !== 1) {
      throw new Error("Required Postgres extension 'pgcrypto' is not installed.");
    }

    const tableResult = await pool.query<{ table_name: string }>(
      `
        select table_name
        from information_schema.tables
        where table_schema = 'public'
          and table_name = any($1::text[])
      `,
      [requiredTables],
    );

    const discoveredTables = new Set(tableResult.rows.map((row) => row.table_name));
    const missingTables = requiredTables.filter((tableName) => !discoveredTables.has(tableName));

    if (missingTables.length > 0) {
      throw new Error(`Missing required database tables: ${missingTables.join(", ")}`);
    }

    logger.info("startup.dependency_check.schema_verified", "Required database schema verified.", {
      requiredTables,
      logFilePath: appConfig.requestLogPath,
    });
  } catch (error) {
    logger.error(
      "startup.dependency_check.failed",
      "Server dependency checks failed. Startup aborted.",
      logErrorContext(error),
    );
    throw error;
  } finally {
    await pool.end();
  }
}
