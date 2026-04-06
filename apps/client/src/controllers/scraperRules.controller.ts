import { ScraperRuleSchema, type ScraperRule } from "@paws/contracts";
import { fetchJson, useApiBaseUrl } from "./apiClient";

export async function getScraperRules(apiBaseUrl: string): Promise<ScraperRule[]> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/scraper-rules`);
  return ScraperRuleSchema.array().parse(data);
}

export function useScraperRulesEndpoint() {
  return `${useApiBaseUrl()}/scraper-rules`;
}
