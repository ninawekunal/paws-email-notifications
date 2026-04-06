import assert from "node:assert/strict";
import test from "node:test";
import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { animalEventsDatasource } from "../datasources/animal-events.datasource.js";
import { animalsDatasource } from "../datasources/animals.datasource.js";
import { scraperRulesDatasource } from "../datasources/scraper-rules.datasource.js";
import { subscribersDatasource } from "../datasources/subscribers.datasource.js";
import { loadAppConfig } from "../config/env.js";
import { createDbPool } from "../db/client.js";
import { closeDb, initializeDb } from "../db/runtime.js";
import { createAppLogger } from "../services/logger.service.js";
import { runStartupDependencyChecks } from "../services/startup.service.js";

const requiredTables = [
  "animals",
  "animal_snapshots",
  "subscribers",
  "subscriptions",
  "scraper_rules",
  "animal_events",
  "notification_deliveries",
] as const;

const currentDir = dirname(fileURLToPath(import.meta.url));
const serverRootDir = resolve(currentDir, "../..");

dotenv.config({ path: resolve(serverRootDir, ".env") });

test("database connectivity and read smoke test", async (t) => {
  const appConfig = loadAppConfig(process.env, serverRootDir);
  const logger = await createAppLogger({
    environment: appConfig.nodeEnv,
    logFilePath: resolve(serverRootDir, "logs/db-smoke-test.log"),
    service: "@paws/server:test",
  });
  const pool = createDbPool(appConfig);

  initializeDb(appConfig);

  try {
    await t.test("startup dependency checks pass", async () => {
      await runStartupDependencyChecks(appConfig, logger);
    });

    await t.test("required tables are readable", async () => {
      const tableCounts = await pool.query<{ table_name: string; row_count: string }>(
        `
          select table_name, row_count
          from (
            select 'animals'::text as table_name, count(*)::text as row_count from animals
            union all
            select 'animal_snapshots'::text, count(*)::text from animal_snapshots
            union all
            select 'subscribers'::text, count(*)::text from subscribers
            union all
            select 'subscriptions'::text, count(*)::text from subscriptions
            union all
            select 'scraper_rules'::text, count(*)::text from scraper_rules
            union all
            select 'animal_events'::text, count(*)::text from animal_events
            union all
            select 'notification_deliveries'::text, count(*)::text from notification_deliveries
          ) counts
          order by table_name asc
        `,
      );

      assert.equal(tableCounts.rowCount, requiredTables.length);

      const discoveredTables = tableCounts.rows.map((row) => row.table_name);
      assert.deepEqual(discoveredTables, [...requiredTables].sort());

      for (const row of tableCounts.rows) {
        assert.match(row.row_count, /^\d+$/);
      }
    });

    await t.test("db-backed datasources return readable collections", async () => {
      const [animals, subscribers, scraperRules, animalEvents] = await Promise.all([
        animalsDatasource.list(),
        subscribersDatasource.list(),
        scraperRulesDatasource.list(),
        animalEventsDatasource.list(),
      ]);

      assert.ok(Array.isArray(animals));
      assert.ok(Array.isArray(subscribers));
      assert.ok(Array.isArray(scraperRules));
      assert.ok(Array.isArray(animalEvents));
    });
  } finally {
    await closeDb();
    await pool.end();
    await logger.close();
  }
});
