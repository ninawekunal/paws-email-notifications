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
  return new Pool({
    connectionString: appConfig.databaseUrl,
  });
}

export type Db = ReturnType<typeof createDb>;
export { schema };
