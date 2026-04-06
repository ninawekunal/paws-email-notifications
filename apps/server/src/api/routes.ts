import type { ServerRoute } from "@hapi/hapi";
import { healthRoute } from "./health.route.js";
import { animalsRoutes } from "./animals.routes.js";
import { animalEventsRoutes } from "./animal-events.routes.js";
import { adminScrapesRoutes } from "./admin-scrapes.routes.js";
import { adminSeedRoutes } from "./admin-seed.routes.js";
import { subscribersRoutes } from "./subscribers.routes.js";
import { scraperRulesRoutes } from "./scraper-rules.routes.js";

export const routes: ServerRoute[] = [
  healthRoute,
  ...animalsRoutes,
  ...animalEventsRoutes,
  ...subscribersRoutes,
  ...scraperRulesRoutes,
  ...adminScrapesRoutes,
  ...adminSeedRoutes,
];
