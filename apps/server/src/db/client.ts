import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { AppConfig } from "../shared/types/index.js";
import * as schema from "./schema/index.js";

export function createDb(appConfig: AppConfig) {
  const pool = createDbPool(appConfig);

  return drizzle({
    client: pool,
    schema,
  });
}

export function createDbPool(appConfig: AppConfig) {
  const pool = new Pool({
    connectionString: appConfig.databaseUrl,
  });

  // Some Postgres poolers (including common serverless poolers) reject startup
  // parameters like `options=-c search_path=...`. Instead, allow setting the
  // search_path per-connection after connect.
  const searchPath = process.env.DATABASE_SEARCH_PATH?.trim();

  if (searchPath) {
    pool.on("connect", (client) => {
      client.query(`set search_path to ${searchPath};`).catch(() => undefined);
    });
  }

  return pool;
}

export type Db = ReturnType<typeof createDb>;
export { schema };
