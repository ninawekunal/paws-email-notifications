export type LogContext = Record<string, unknown>;
export type LogLevel = "debug" | "info" | "warn" | "error";

export type AppLogger = {
  logFilePath: string;
  debug: (event: string, message: string, context?: LogContext) => void;
  info: (event: string, message: string, context?: LogContext) => void;
  warn: (event: string, message: string, context?: LogContext) => void;
  error: (event: string, message: string, context?: LogContext) => void;
  flush: () => Promise<void>;
  close: () => Promise<void>;
};
