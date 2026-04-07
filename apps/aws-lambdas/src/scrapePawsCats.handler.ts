import type { Handler } from "aws-lambda";
import { bootstrapLambda } from "./lambda-bootstrap.js";
import { syncPawsCatsAnimals } from "../../server/src/services/sync-paws-cats.service.js";
import { logErrorContext } from "../../server/src/services/logger.service.js";

type Result = {
  ok: true;
  result: unknown;
};

export const handler: Handler = async () => {
  const { appConfig, logger, close } = await bootstrapLambda();

  try {
    const result = await syncPawsCatsAnimals(appConfig);
    logger.info("scrapePawsCats.ok", "Scrape job completed.", {
      hadChanges: result.hadChanges,
      ranHeavySync: result.ranHeavySync,
      counts: result.counts,
    });
    return { ok: true, result } satisfies Result;
  } catch (error) {
    const cause = (error as { cause?: unknown } | null | undefined)?.cause;
    logger.error(
      "scrapePawsCats.failed",
      "Scrape job failed.",
      cause ? { ...logErrorContext(error), cause: cause instanceof Error ? cause.message : String(cause) } : logErrorContext(error),
    );
    throw error;
  } finally {
    await close();
  }
};
