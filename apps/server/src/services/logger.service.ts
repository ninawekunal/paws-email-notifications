import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { AppLogger, LogContext, LogLevel } from "../shared/types/index.js";

type CreateAppLoggerOptions = {
  environment: string;
  logFilePath: string;
  service: string;
};

type SerializedError = {
  message: string;
  name: string;
  stack?: string;
};

function serializeError(error: unknown): SerializedError | string {
  if (error instanceof Error) {
    return {
      message: error.message,
      name: error.name,
      stack: error.stack,
    };
  }

  return typeof error === "string" ? error : JSON.stringify(error);
}

export async function createAppLogger(
  options: CreateAppLoggerOptions,
): Promise<AppLogger> {
  await mkdir(dirname(options.logFilePath), { recursive: true });
  await appendFile(options.logFilePath, "", "utf8");

  let writeQueue = Promise.resolve();
  let isClosed = false;

  const enqueue = (level: LogLevel, event: string, message: string, context: LogContext = {}) => {
    if (isClosed) {
      return;
    }

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      service: options.service,
      environment: options.environment,
      event,
      message,
      ...context,
    };

    const line = `${JSON.stringify(entry)}\n`;
    const output = level === "error" ? process.stderr : process.stdout;
    output.write(line);

    writeQueue = writeQueue
      .then(() => appendFile(options.logFilePath, line, "utf8"))
      .catch((error) => {
        const fallbackLine = `${JSON.stringify({
          timestamp: new Date().toISOString(),
          level: "error",
          service: options.service,
          environment: options.environment,
          event: "logger.write_failed",
          message: "Failed to persist a log entry.",
          logFilePath: options.logFilePath,
          error: serializeError(error),
        })}\n`;
        process.stderr.write(fallbackLine);
      });
  };

  return {
    logFilePath: options.logFilePath,
    debug: (event, message, context) => enqueue("debug", event, message, context),
    info: (event, message, context) => enqueue("info", event, message, context),
    warn: (event, message, context) => enqueue("warn", event, message, context),
    error: (event, message, context) => enqueue("error", event, message, context),
    flush: async () => {
      await writeQueue;
    },
    close: async () => {
      isClosed = true;
      await writeQueue;
    },
  };
}

export function logErrorContext(error: unknown, context: LogContext = {}) {
  return {
    ...context,
    error: serializeError(error),
  };
}
