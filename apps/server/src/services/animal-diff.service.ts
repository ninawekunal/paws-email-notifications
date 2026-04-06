import {
  type Animal,
  type AnimalEvent,
  type AnimalEventType,
  type AnimalSnapshot,
} from "@paws/contracts";
import { randomUUID } from "node:crypto";
import type { PendingAnimalHint } from "./paws-cats.scraper.js";

export type ApplyAnimalScrapeSnapshotInput = {
  existingAnimals: Animal[];
  openAnimals: Animal[];
  pendingAnimals: PendingAnimalHint[];
  scrapedAt: string;
};

export type ApplyAnimalScrapeSnapshotResult = {
  nextAnimals: Animal[];
  createdEvents: AnimalEvent[];
  createdSnapshots: AnimalSnapshot[];
  summary: {
    matchedPendingAnimals: number;
    openAnimals: number;
    pendingAnimals: number;
    unresolvedPendingAnimals: number;
    unlistedAnimals: number;
  };
};

export function applyAnimalScrapeSnapshot(
  input: ApplyAnimalScrapeSnapshotInput,
): ApplyAnimalScrapeSnapshotResult {
  const existingById = new Map(input.existingAnimals.map((animal) => [animal.id, animal]));
  const openAnimalsById = new Map(input.openAnimals.map((animal) => [animal.id, animal]));
  const pendingMatches = matchPendingAnimals(input.pendingAnimals, input.existingAnimals, openAnimalsById);
  const nextAnimals: Animal[] = [];
  const createdEvents: AnimalEvent[] = [];
  const createdSnapshots: AnimalSnapshot[] = [];

  for (const openAnimal of input.openAnimals) {
    const previousAnimal = existingById.get(openAnimal.id);
    const nextAnimal = buildNextOpenAnimal(previousAnimal, openAnimal, input.scrapedAt);

    pushAnimalIfChanged(nextAnimals, createdEvents, createdSnapshots, previousAnimal, nextAnimal, input.scrapedAt);
  }

  for (const existingAnimal of input.existingAnimals) {
    if (openAnimalsById.has(existingAnimal.id)) {
      continue;
    }

    const pendingHint = pendingMatches.get(existingAnimal.id);

    if (pendingHint) {
      const pendingAnimal = {
        ...existingAnimal,
        status: "pending" as const,
        lastSeenAt: input.scrapedAt,
      };

      pushAnimalIfChanged(nextAnimals, createdEvents, createdSnapshots, existingAnimal, pendingAnimal, input.scrapedAt);
      continue;
    }

    const unlistedAnimal = {
      ...existingAnimal,
      status: "unlisted" as const,
    };

    pushAnimalIfChanged(nextAnimals, createdEvents, createdSnapshots, existingAnimal, unlistedAnimal, input.scrapedAt);
  }

  // Create new animals for unmatched pending hints
  const unmatchedPendingAnimals = input.pendingAnimals.filter(
    (hint) => !Array.from(pendingMatches.values()).includes(hint)
  );

  for (const pendingHint of unmatchedPendingAnimals) {
    const newPendingAnimal = buildNewPendingAnimal(pendingHint, input.scrapedAt);
    pushAnimalIfChanged(nextAnimals, createdEvents, createdSnapshots, undefined, newPendingAnimal, input.scrapedAt);
  }

  return {
    nextAnimals: nextAnimals.sort((left, right) => left.name.localeCompare(right.name)),
    createdEvents,
    createdSnapshots,
    summary: {
      matchedPendingAnimals: pendingMatches.size,
      openAnimals: nextAnimals.filter((animal) => animal.status === "open").length,
      pendingAnimals: nextAnimals.filter((animal) => animal.status === "pending").length,
      unresolvedPendingAnimals: 0, // All pending hints are now either matched or created as new animals
      unlistedAnimals: nextAnimals.filter((animal) => animal.status === "unlisted").length,
    },
  };
}

function buildNextOpenAnimal(previousAnimal: Animal | undefined, openAnimal: Animal, scrapedAt: string): Animal {
  return {
    ...previousAnimal,
    ...openAnimal,
    status: "open",
    firstSeenAt: previousAnimal?.firstSeenAt ?? scrapedAt,
    lastSeenAt: scrapedAt,
  };
}

function buildNewPendingAnimal(pendingHint: PendingAnimalHint, scrapedAt: string): Animal {
  return {
    id: randomUUID(),
    species: "cat",
    name: pendingHint.name,
    status: "pending",
    imageUrl: pendingHint.imageUrl,
    firstSeenAt: scrapedAt,
    lastSeenAt: scrapedAt,
  };
}

function pushAnimalIfChanged(
  nextAnimals: Animal[],
  createdEvents: AnimalEvent[],
  createdSnapshots: AnimalSnapshot[],
  previousAnimal: Animal | undefined,
  nextAnimal: Animal,
  scrapedAt: string,
) {
  nextAnimals.push(nextAnimal);

  if (!previousAnimal || getAnimalFingerprint(previousAnimal) !== getAnimalFingerprint(nextAnimal)) {
    createdSnapshots.push(createSnapshot(nextAnimal, scrapedAt));
  }

  const eventType = determineEventType(previousAnimal, nextAnimal);

  if (eventType) {
    createdEvents.push(createAnimalEvent(previousAnimal, nextAnimal, eventType, scrapedAt));
  }
}

function determineEventType(previousAnimal: Animal | undefined, nextAnimal: Animal): AnimalEventType | undefined {
  if (!previousAnimal) {
    return nextAnimal.status === "open" ? "ANIMAL_OPENED" : undefined;
  }

  if (previousAnimal.status !== "open" && nextAnimal.status === "open") {
    return "ANIMAL_OPENED";
  }

  if (previousAnimal.status !== "pending" && nextAnimal.status === "pending") {
    return "ANIMAL_PENDING";
  }

  if (previousAnimal.status !== "unlisted" && nextAnimal.status === "unlisted") {
    return "ANIMAL_UNLISTED";
  }

  if (getAnimalFingerprint(previousAnimal) !== getAnimalFingerprint(nextAnimal)) {
    return "ANIMAL_UPDATED";
  }

  return undefined;
}

function createAnimalEvent(
  previousAnimal: Animal | undefined,
  nextAnimal: Animal,
  eventType: AnimalEventType,
  occurredAt: string,
): AnimalEvent {
  return {
    id: randomUUID(),
    animalId: nextAnimal.id,
    animalName: nextAnimal.name,
    species: nextAnimal.species,
    eventType,
    previousStatus: previousAnimal?.status,
    currentStatus: nextAnimal.status,
    occurredAt,
    sourceUrl: nextAnimal.sourceUrl,
  };
}

function createSnapshot(animal: Animal, capturedAt: string): AnimalSnapshot {
  return {
    id: randomUUID(),
    animalId: animal.id,
    capturedAt,
    fingerprint: getAnimalFingerprint(animal),
    animal,
  };
}

function matchPendingAnimals(
  pendingAnimals: PendingAnimalHint[],
  existingAnimals: Animal[],
  openAnimalsById: Map<string, Animal>,
) {
  const pendingMatches = new Map<string, PendingAnimalHint>();
  const availableCandidates = existingAnimals.filter((animal) => !openAnimalsById.has(animal.id));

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

function getAnimalFingerprint(animal: Animal) {
  return JSON.stringify({
    id: animal.id,
    species: animal.species,
    name: animal.name,
    breed: animal.breed,
    age: animal.age,
    location: animal.location,
    status: animal.status,
    imageUrl: animal.imageUrl,
    imageUrls: animal.imageUrls ?? [],
    sourceUrl: animal.sourceUrl,
    description: animal.description,
    sex: animal.sex,
    size: animal.size,
    color: animal.color,
    spayedNeutered: animal.spayedNeutered,
  });
}
