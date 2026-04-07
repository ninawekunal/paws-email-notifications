import type { AppConfig, AppLogger } from "../../server/src/shared/types/index.js";
import { loadAppConfig } from "../../server/src/config/env.js";
import { initializeDb, closeDb } from "../../server/src/db/runtime.js";
import { createAppLogger, logErrorContext } from "../../server/src/services/logger.service.js";
import { sql } from "drizzle-orm";

type BootstrapResult = {
  appConfig: AppConfig;
  logger: AppLogger;
  close: () => Promise<void>;
};

const REQUIRED_PUBLIC_ANIMALS_COLUMNS = [
  "id",
  "external_id",
  "species",
  "name",
  "status",
  "breed",
  "age_label",
  "sex",
  "spayed_neutered",
  "location_name",
  "detail_url",
  "primary_image_url",
  "description",
  "first_seen_at",
  "last_seen_at",
  "created_at",
  "updated_at",
] as const;

let diagnosticsRan = false;

function stripUnsupportedNeonStartupOptions(databaseUrl: string) {
  // Neon pooler rejects some startup params (notably search_path).
  // If the secret's DATABASE_URL already includes `options=...search_path...`,
  // strip it and rely on DATABASE_SEARCH_PATH + pool connect hook instead.
  try {
    const url = new URL(databaseUrl);
    const options = url.searchParams.get("options");

    if (options && options.includes("search_path")) {
      url.searchParams.delete("options");
      return url.toString();
    }

    return databaseUrl;
  } catch {
    return databaseUrl;
  }
}

export async function bootstrapLambda(): Promise<BootstrapResult> {
  // Lambda has a writable /tmp only. Keep server logger consistent but safe.
  if (!process.env.REQUEST_LOG_PATH) {
    process.env.REQUEST_LOG_PATH = "/tmp/request.log";
  }

  // CloudFormation/SAM parameters often default optional strings to "" which trips
  // server env validation (expects undefined when not configured). Normalize here.
  for (const key of ["BREVO_API_KEY", "EMAIL_FROM", "EMAIL_FROM_NAME", "INTERNAL_CRON_SECRET"] as const) {
    const value = process.env[key];
    if (typeof value === "string" && value.trim() === "") {
      delete process.env[key];
    }
  }

  // Ensure the DB session uses the isolated schema first.
  // Do NOT use DATABASE_URL `options=-c ...` because poolers can reject it.
  if (!process.env.DATABASE_SEARCH_PATH) {
    process.env.DATABASE_SEARCH_PATH = "paws_app,public";
  }

  if (process.env.DATABASE_URL) {
    process.env.DATABASE_URL = stripUnsupportedNeonStartupOptions(process.env.DATABASE_URL);
  }

  const appConfig = loadAppConfig(process.env, process.cwd());
  const logger = await createAppLogger({
    environment: appConfig.nodeEnv,
    logFilePath: appConfig.requestLogPath,
    service: "aws-lambda",
  });

  const db = initializeDb(appConfig);

  if (!diagnosticsRan) {
    diagnosticsRan = true;

    try {
      const ping = await db.execute<{ ok: number; current_schema: string; search_path: string }>(sql`
        select
          1 as ok,
          current_schema() as current_schema,
          current_setting('search_path') as search_path
      `);

      const row = ping.rows[0];
      logger.info("lambda.db_connectivity_ok", "Database connectivity check succeeded.", {
        currentSchema: row?.current_schema,
        searchPath: row?.search_path,
      });
    } catch (error) {
      logger.error(
        "lambda.db_connectivity_failed",
        "Database connectivity check failed.",
        logErrorContext(error),
      );
    }

    try {
      const result = await db.execute<{ column_name: string }>(sql`
        select column_name
        from information_schema.columns
        where table_schema = 'paws_app' and table_name = 'animals'
        order by ordinal_position
      `);

      const existingColumns = new Set(result.rows.map((row) => row.column_name));
      const missingColumns = REQUIRED_PUBLIC_ANIMALS_COLUMNS.filter((column) => !existingColumns.has(column));

      if (missingColumns.length > 0) {
        logger.error("lambda.schema_mismatch", "Database schema mismatch detected.", {
          table: "paws_app.animals",
          missingColumns,
          hint:
            "Apply the repo migration apps/server/drizzle/0000_demonic_purple_man.sql, or align your table columns with the server schema.",
        });
      } else {
        logger.info("lambda.schema_ok", "Database schema check passed.", {
          table: "paws_app.animals",
        });
      }
    } catch (error) {
      logger.error("lambda.schema_check_failed", "Failed to check database schema.", logErrorContext(error));
    }
  }

  return {
    appConfig,
    logger,
    close: async () => {
      try {
        await closeDb();
      } catch (error) {
        logger.error("lambda.closeDb_failed", "Failed to close DB pool.", logErrorContext(error));
      } finally {
        await logger.flush().catch(() => undefined);
        await logger.close().catch(() => undefined);
      }
    },
  };
}
