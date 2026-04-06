import type { ScraperRule } from "@paws/contracts";
import { asc } from "drizzle-orm";
import { getDb } from "../db/runtime.js";
import { scraperRules } from "../db/schema/index.js";
import { mapScraperRuleRowToContractRule, normalizeScraperRuleForPersistence } from "./db-mappers.js";

function getRuleName(rule: ScraperRule) {
  return `scrape-${rule.species}-${rule.id}`;
}

export const scraperRulesDatasource = {
  async list() {
    const db = getDb();
    const rows = await db.select().from(scraperRules).orderBy(asc(scraperRules.createdAt));
    return rows
      .map(mapScraperRuleRowToContractRule)
      .filter((rule): rule is ScraperRule => Boolean(rule));
  },

  async replaceAll(nextRules: ScraperRule[]) {
    if (nextRules.length === 0) {
      return;
    }

    const db = getDb();

    await db.transaction(async (tx) => {
      for (const rule of nextRules) {
        const values = normalizeScraperRuleForPersistence(rule);

        await tx
          .insert(scraperRules)
          .values({
            name: getRuleName(rule),
            ruleType: "scrape",
            species: values.species,
            cron: values.cron,
            timezone: values.timezone,
            enabled: values.enabled,
          })
          .onConflictDoUpdate({
            target: scraperRules.name,
            set: {
              species: values.species,
              cron: values.cron,
              timezone: values.timezone,
              enabled: values.enabled,
              updatedAt: new Date(),
            },
          });
      }
    });
  },
};
