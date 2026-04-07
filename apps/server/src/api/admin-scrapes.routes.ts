import Boom from "@hapi/boom";
import type { ServerRoute } from "@hapi/hapi";
import { scrapeJob } from "../jobs/scrape.job.js";
import { getAppConfig } from "../plugins/app-config.plugin.js";

export const adminScrapesRoutes: ServerRoute[] = [
  {
    method: "POST",
    path: "/api/admin/scrapes/paws/cats/run",
    handler: async (request) => {
      const appConfig = getAppConfig(request.server);
      const cronSecret = appConfig.internalCronSecret;

      if (cronSecret) {
        const provided =
          (request.headers["x-internal-cron-secret"] as string | undefined) ??
          (request.headers["X-Internal-Cron-Secret"] as string | undefined);

        if (!provided || provided !== cronSecret) {
          throw Boom.unauthorized("Missing or invalid internal cron secret.");
        }
      }

      return scrapeJob.runPawsCats(appConfig);
    },
  },
];
