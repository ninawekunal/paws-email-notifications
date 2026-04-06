import { z } from "zod";
import { AnimalSpeciesSchema } from "./animal.js";

export const ScraperRuleSchema = z.object({
  id: z.string(),
  species: AnimalSpeciesSchema,
  cron: z.string(),
  timezone: z.string().default("America/Los_Angeles"),
  enabled: z.boolean().default(true),
});

export type ScraperRule = z.infer<typeof ScraperRuleSchema>;
