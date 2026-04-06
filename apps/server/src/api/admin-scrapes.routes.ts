import type { ServerRoute } from "@hapi/hapi";
import { scrapeJob } from "../jobs/scrape.job.js";
import { getAppConfig } from "../plugins/app-config.plugin.js";

export const adminScrapesRoutes: ServerRoute[] = [
  {
    method: "POST",
    path: "/api/admin/scrapes/paws/cats/run",
    handler: async (request) => {
      const appConfig = getAppConfig(request.server);
      return scrapeJob.runPawsCats(appConfig);
    },
  },
];
