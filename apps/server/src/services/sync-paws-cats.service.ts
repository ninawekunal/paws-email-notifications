import type { Animal, AnimalSyncResult } from "@paws/contracts";
import { animalsDatasource } from "../datasources/animals.datasource.js";
import type { AppConfig } from "../shared/types/index.js";
import { runPawsCatsScrape } from "./run-paws-cats-scrape.service.js";
import {
  type PawsCatsListingAnimal,
  type PawsCatsListingResult,
  type PendingAnimalHint,
  scrapePawsCatsListing,
} from "./paws-cats.scraper.js";

export async function syncPawsCatsAnimals(appConfig: AppConfig): Promise<AnimalSyncResult> {
  const existingAnimals = await animalsDatasource.list();
  const listingResult = await scrapePawsCatsListing(appConfig);
  const listingDelta = detectListingDelta(existingAnimals, listingResult);

  if (!listingDelta.hadChanges) {
    return {
      checkedAt: listingResult.scrapedAt,
      sourceUrl: listingResult.sourceUrl,
      hadChanges: false,
      ranHeavySync: false,
      message: "Animals are already in sync. No new PAWS changes were detected.",
      counts: {
        listingOpenAnimals: listingResult.openAnimals.length,
        listingPendingAnimals: listingResult.pendingAnimals.length,
        eventsCreated: 0,
        matchedPendingAnimals: listingDelta.matchedPendingAnimals,
        snapshotsCreated: 0,
        totalOpenAnimals: existingAnimals.filter((animal) => animal.status === "open").length,
        totalPendingAnimals: existingAnimals.filter((animal) => animal.status === "pending").length,
        totalUnlistedAnimals: existingAnimals.filter((animal) => animal.status === "unlisted").length,
        unresolvedPendingAnimals: listingDelta.unresolvedPendingAnimals,
      },
      events: [],
    };
  }

  const scrapeResult = await runPawsCatsScrape(appConfig, listingResult);
  const hasNewData = scrapeResult.counts.eventsCreated > 0 || scrapeResult.counts.snapshotsCreated > 0;

  return {
    checkedAt: scrapeResult.scrapedAt,
    sourceUrl: scrapeResult.sourceUrl,
    hadChanges: true,
    ranHeavySync: true,
    message: hasNewData
      ? `Sync complete. ${scrapeResult.counts.eventsCreated} animal event${scrapeResult.counts.eventsCreated === 1 ? "" : "s"} detected.`
      : "Sync completed after a listing delta check, but no new canonical animal changes were saved.",
    counts: scrapeResult.counts,
    events: scrapeResult.events,
  };
}

function detectListingDelta(existingAnimals: Animal[], listingResult: PawsCatsListingResult) {
  const existingById = new Map(existingAnimals.map((animal) => [animal.id, animal]));
  const openListingIds = new Set(listingResult.openAnimals.map((animal) => animal.id));
  const pendingMatches = matchPendingAnimals(
    listingResult.pendingAnimals,
    existingAnimals,
    openListingIds,
  );

  for (const listingAnimal of listingResult.openAnimals) {
    const existingAnimal = existingById.get(listingAnimal.id);

    if (!existingAnimal) {
      return {
        hadChanges: true,
        matchedPendingAnimals: pendingMatches.size,
        unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
      };
    }

    if (existingAnimal.status !== "open") {
      return {
        hadChanges: true,
        matchedPendingAnimals: pendingMatches.size,
        unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
      };
    }

    if (getListingComparableFingerprint(existingAnimal) !== getListingFingerprint(listingAnimal)) {
      return {
        hadChanges: true,
        matchedPendingAnimals: pendingMatches.size,
        unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
      };
    }
  }

  for (const existingAnimal of existingAnimals) {
    if (openListingIds.has(existingAnimal.id)) {
      continue;
    }

    if (pendingMatches.has(existingAnimal.id)) {
      if (existingAnimal.status !== "pending") {
        return {
          hadChanges: true,
          matchedPendingAnimals: pendingMatches.size,
          unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
        };
      }

      continue;
    }

    if (existingAnimal.status === "open" || existingAnimal.status === "pending") {
      return {
        hadChanges: true,
        matchedPendingAnimals: pendingMatches.size,
        unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
      };
    }
  }

  return {
    hadChanges: false,
    matchedPendingAnimals: pendingMatches.size,
    unresolvedPendingAnimals: listingResult.pendingAnimals.length - pendingMatches.size,
  };
}

function matchPendingAnimals(
  pendingAnimals: PendingAnimalHint[],
  existingAnimals: Animal[],
  openListingIds: Set<string>,
) {
  const pendingMatches = new Map<string, PendingAnimalHint>();
  const availableCandidates = existingAnimals.filter((animal) => !openListingIds.has(animal.id));

  for (const pendingAnimal of pendingAnimals) {
    const matchedByImage = pendingAnimal.imageUrl
      ? availableCandidates.find(
          (candidate) => !pendingMatches.has(candidate.id) && candidate.imageUrl === pendingAnimal.imageUrl,
        )
      : undefined;

    const matchedAnimal =
      matchedByImage ??
      availableCandidates.find(
        (candidate) =>
          !pendingMatches.has(candidate.id) &&
          normalizeAnimalName(candidate.name) === normalizeAnimalName(pendingAnimal.name),
      );

    if (matchedAnimal) {
      pendingMatches.set(matchedAnimal.id, pendingAnimal);
    }
  }

  return pendingMatches;
}

function normalizeAnimalName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function getListingComparableFingerprint(animal: Animal) {
  return JSON.stringify({
    age: animal.age,
    breed: animal.breed,
    id: animal.id,
    imageUrl: animal.imageUrl,
    location: animal.location,
    name: animal.name,
    sex: animal.sex,
    spayedNeutered: animal.spayedNeutered,
    status: animal.status,
  });
}

function getListingFingerprint(animal: PawsCatsListingAnimal) {
  return JSON.stringify({
    age: animal.age,
    breed: animal.breed,
    id: animal.id,
    imageUrl: animal.imageUrl,
    location: animal.location,
    name: animal.name,
    sex: animal.sex,
    spayedNeutered: animal.spayedNeutered,
    status: "open",
  });
}
