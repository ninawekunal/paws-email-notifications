import type { Handler } from "aws-lambda";
import { bootstrapLambda } from "./lambda-bootstrap.js";
import { notificationWorker } from "../../server/src/workers/notification.worker.js";
import { logErrorContext } from "../../server/src/services/logger.service.js";

type Result = {
  ok: true;
  processed: number;
};

export const handler: Handler = async () => {
  const { appConfig, logger, close } = await bootstrapLambda();

  try {
    const results = await notificationWorker.run(appConfig, logger);
    logger.info("sendNotifications.ok", "Notification worker completed.", {
      processed: results.length,
    });
    return { ok: true, processed: results.length } satisfies Result;
  } catch (error) {
    const cause = (error as { cause?: unknown } | null | undefined)?.cause;
    logger.error(
      "sendNotifications.failed",
      "Notification worker failed.",
      cause ? { ...logErrorContext(error), cause: cause instanceof Error ? cause.message : String(cause) } : logErrorContext(error),
    );
    throw error;
  } finally {
    await close();
  }
};
