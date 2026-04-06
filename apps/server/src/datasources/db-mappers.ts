import {
  AnimalEventSchema,
  AnimalSchema,
  AnimalSexSchema,
  AnimalSnapshotSchema,
  DEFAULT_SUBSCRIBER_PREFERENCES,
  type Animal,
  type AnimalEvent,
  type AnimalSnapshot,
  type AnimalSex,
  type ScraperRule,
  type Subscriber,
} from "@paws/contracts";
import type { InferSelectModel } from "drizzle-orm";
import { animals, scraperRules, subscribers } from "../db/schema/index.js";

type AnimalRow = InferSelectModel<typeof animals>;
type SubscriberRow = InferSelectModel<typeof subscribers>;
type ScraperRuleRow = InferSelectModel<typeof scraperRules>;

const dbAnimalEventTypeToContract = {
  animal_opened: "ANIMAL_OPENED",
  animal_pending: "ANIMAL_PENDING",
  animal_updated: "ANIMAL_UPDATED",
  animal_unlisted: "ANIMAL_UNLISTED",
} as const;

const contractAnimalEventTypeToDb = {
  ANIMAL_OPENED: "animal_opened",
  ANIMAL_PENDING: "animal_pending",
  ANIMAL_UPDATED: "animal_updated",
  ANIMAL_UNLISTED: "animal_unlisted",
} as const;

export function mapAnimalRowToContractAnimal(
  row: AnimalRow,
  latestSnapshot?: AnimalSnapshot,
): Animal {
  const snapshotAnimal = latestSnapshot?.animal;
  const parsedAnimal = AnimalSchema.parse({
    id: row.externalId,
    species: row.species,
    name: row.name,
    breed: row.breed ?? snapshotAnimal?.breed,
    age: row.ageLabel ?? snapshotAnimal?.age,
    location: row.locationName ?? snapshotAnimal?.location,
    status: row.status,
    imageUrl: row.primaryImageUrl ?? snapshotAnimal?.imageUrl,
    imageUrls: snapshotAnimal?.imageUrls,
    sourceUrl: row.detailUrl ?? snapshotAnimal?.sourceUrl,
    description: row.description ?? snapshotAnimal?.description,
    sex: parseAnimalSex(row.sex) ?? snapshotAnimal?.sex,
    size: snapshotAnimal?.size,
    color: snapshotAnimal?.color,
    spayedNeutered:
      row.spayedNeutered === null ? snapshotAnimal?.spayedNeutered : row.spayedNeutered ?? undefined,
    firstSeenAt: row.firstSeenAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
  });

  return parsedAnimal;
}

export function mapSubscriberRowToContractSubscriber(row: SubscriberRow): Subscriber {
  return {
    id: row.id,
    email: row.email,
    active: row.status === "active",
    status: row.status,
    preferences: DEFAULT_SUBSCRIBER_PREFERENCES,
    selectedAnimalIds: [],
    animalNotificationStatuses: [],
    lastNotificationAt: row.lastNotificationAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapScraperRuleRowToContractRule(row: ScraperRuleRow): ScraperRule | null {
  if (row.species === "all") {
    return null;
  }

  return {
    id: row.id,
    species: row.species,
    cron: row.cron,
    timezone: row.timezone,
    enabled: row.enabled,
  };
}

export function mapContractEventTypeToDb(eventType: AnimalEvent["eventType"]) {
  return contractAnimalEventTypeToDb[eventType];
}

export function mapDbEventTypeToContract(eventType: keyof typeof dbAnimalEventTypeToContract) {
  return dbAnimalEventTypeToContract[eventType];
}

export function parseAnimalSnapshotRecord(value: unknown) {
  const parsed = AnimalSnapshotSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function parseAnimalEventRecord(value: unknown) {
  const parsed = AnimalEventSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function normalizeAnimalForPersistence(animal: Animal) {
  return {
    externalId: animal.id,
    species: animal.species,
    name: animal.name,
    status: animal.status,
    breed: animal.breed ?? null,
    ageLabel: animal.age ?? null,
    sex: animal.sex ?? null,
    spayedNeutered: animal.spayedNeutered ?? null,
    locationName: animal.location ?? null,
    detailUrl: animal.sourceUrl ?? `https://www.paws.org/animal?animal_id=${animal.id}`,
    primaryImageUrl: animal.imageUrl ?? null,
    description: animal.description ?? null,
    firstSeenAt: animal.firstSeenAt ? new Date(animal.firstSeenAt) : new Date(),
    lastSeenAt: animal.lastSeenAt ? new Date(animal.lastSeenAt) : new Date(),
    updatedAt: new Date(),
  };
}

export function normalizeSubscriberForPersistence(subscriber: Subscriber) {
  return {
    email: subscriber.email.trim().toLowerCase(),
    status: subscriber.active ? ("active" as const) : ("unsubscribed" as const),
    updatedAt: new Date(),
  };
}

export function normalizeScraperRuleForPersistence(rule: ScraperRule) {
  return {
    id: rule.id,
    species: rule.species,
    cron: rule.cron,
    timezone: rule.timezone,
    enabled: rule.enabled,
  };
}

function parseAnimalSex(value: string | null): AnimalSex | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = AnimalSexSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}
