import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAppConfig } from "./config/env.js";
import { initializeDb } from "./db/runtime.js";
import { createAppLogger, logErrorContext } from "./services/logger.service.js";
import { runStartupDependencyChecks } from "./services/startup.service.js";
import { startServer } from "./server.js";
import type { AppLogger } from "./shared/types/index.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const serverRootDir = resolve(currentDir, "..");
dotenv.config({ path: resolve(serverRootDir, ".env") });

const fallbackLogPath = resolve(serverRootDir, "logs/request.log");
let logger: AppLogger | undefined;

try {
  const appConfig = loadAppConfig(process.env, serverRootDir);
  logger = await createAppLogger({
    environment: appConfig.nodeEnv,
    logFilePath: appConfig.requestLogPath,
    service: "@paws/server",
  });

  logger.info("startup.begin", "Starting server bootstrap.", {
    requestLogPath: appConfig.requestLogPath,
    nodeEnv: appConfig.nodeEnv,
  });

  await runStartupDependencyChecks(appConfig, logger);
  initializeDb(appConfig);
  await startServer(appConfig, logger);
} catch (error) {
  const fallbackLogger =
    logger ??
    (await createAppLogger({
      environment: process.env.NODE_ENV ?? "development",
      logFilePath: fallbackLogPath,
      service: "@paws/server",
    }));

  fallbackLogger.error(
    "startup.failed",
    "Server failed to start. Boot aborted.",
    logErrorContext(error),
  );
  await fallbackLogger.close();
  process.exit(1);
}
