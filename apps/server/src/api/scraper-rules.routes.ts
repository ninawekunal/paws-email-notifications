import type { ServerRoute } from "@hapi/hapi";
import { scraperRuleStore } from "../stores/scraper-rule.store.js";

export const scraperRulesRoutes: ServerRoute[] = [
  {
    method: "GET",
    path: "/api/scraper-rules",
    handler: () => scraperRuleStore.list(),
  },
];
