import type { AppConfig } from "../shared/types/index.js";
import { createDb, type Db } from "./client.js";

let db: Db | undefined;

export function initializeDb(appConfig: AppConfig) {
  if (!db) {
    db = createDb(appConfig);
  }

  return db;
}

export function getDb() {
  if (!db) {
    throw new Error("Database has not been initialized. Call initializeDb() during server startup.");
  }

  return db;
}

export async function closeDb() {
  if (!db) {
    return;
  }

  await db.$client.end();
  db = undefined;
}
