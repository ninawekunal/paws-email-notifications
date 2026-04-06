import type { AppConfig } from "../shared/types/index.js";
import { syncPawsCatsAnimals } from "../services/sync-paws-cats.service.js";

export const scrapeJob = {
  name: "scrape-paws-animals",
  description: "Check PAWS animal listings quickly, then run a full sync only when a delta is detected.",
  runPawsCats: (appConfig: AppConfig) => syncPawsCatsAnimals(appConfig),
};
