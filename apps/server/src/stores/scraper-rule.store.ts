import type { ScraperRule } from "@paws/contracts";
import { scraperRulesDatasource } from "../datasources/scraper-rules.datasource.js";

export const scraperRuleStore = {
  list: () => scraperRulesDatasource.list(),
  upsertMany: (rules: ScraperRule[]) => scraperRulesDatasource.replaceAll(rules),
};
