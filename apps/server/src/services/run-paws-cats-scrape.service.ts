import { animalEventsDatasource } from "../datasources/animal-events.datasource.js";
import { animalSnapshotsDatasource } from "../datasources/animal-snapshots.datasource.js";
import { animalsDatasource } from "../datasources/animals.datasource.js";
import type { AppConfig } from "../shared/types/index.js";
import { applyAnimalScrapeSnapshot } from "./animal-diff.service.js";
import { type PawsCatsListingResult, scrapePawsCats } from "./paws-cats.scraper.js";

export async function runPawsCatsScrape(
  appConfig: AppConfig,
  listingResult?: PawsCatsListingResult,
) {
  const scrapeResult = await scrapePawsCats(appConfig, listingResult);
  const existingAnimals = await animalsDatasource.list();
  const diffResult = applyAnimalScrapeSnapshot({
    existingAnimals,
    openAnimals: scrapeResult.openAnimals,
    pendingAnimals: scrapeResult.pendingAnimals,
    scrapedAt: scrapeResult.scrapedAt,
  });

  await animalsDatasource.replaceAll(diffResult.nextAnimals);
  await animalSnapshotsDatasource.appendMany(diffResult.createdSnapshots);
  await animalEventsDatasource.appendMany(diffResult.createdEvents);

  return {
    scrapedAt: scrapeResult.scrapedAt,
    sourceUrl: scrapeResult.sourceUrl,
    counts: {
      listingOpenAnimals: scrapeResult.openAnimals.length,
      listingPendingAnimals: scrapeResult.pendingAnimals.length,
      eventsCreated: diffResult.createdEvents.length,
      matchedPendingAnimals: diffResult.summary.matchedPendingAnimals,
      snapshotsCreated: diffResult.createdSnapshots.length,
      totalOpenAnimals: diffResult.summary.openAnimals,
      totalPendingAnimals: diffResult.summary.pendingAnimals,
      totalUnlistedAnimals: diffResult.summary.unlistedAnimals,
      unresolvedPendingAnimals: diffResult.summary.unresolvedPendingAnimals,
    },
    events: diffResult.createdEvents,
  };
}
