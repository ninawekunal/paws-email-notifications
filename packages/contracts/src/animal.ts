import { z } from "zod";

export const AnimalSpeciesSchema = z.enum(["cat", "dog"]);
export const AnimalStatusSchema = z.enum(["open", "pending", "unlisted", "adopted"]);
export const AnimalSexSchema = z.enum(["male", "female"]);
export const AnimalEventTypeSchema = z.enum([
  "ANIMAL_OPENED",
  "ANIMAL_PENDING",
  "ANIMAL_UPDATED",
  "ANIMAL_UNLISTED",
]);

export const AnimalSchema = z.object({
  id: z.string(),
  species: AnimalSpeciesSchema,
  name: z.string(),
  breed: z.string().optional(),
  age: z.string().optional(),
  location: z.string().optional(),
  status: AnimalStatusSchema,
  imageUrl: z.string().url().optional(),
  imageUrls: z.array(z.string().url()).optional(),
  sourceUrl: z.string().url().optional(),
  description: z.string().optional(),
  sex: AnimalSexSchema.optional(),
  size: z.string().optional(),
  color: z.string().optional(),
  spayedNeutered: z.boolean().optional(),
  firstSeenAt: z.string().datetime().optional(),
  lastSeenAt: z.string().datetime().optional(),
});

export const AnimalEventSchema = z.object({
  id: z.string(),
  animalId: z.string(),
  animalName: z.string(),
  species: AnimalSpeciesSchema,
  eventType: AnimalEventTypeSchema,
  previousStatus: AnimalStatusSchema.optional(),
  currentStatus: AnimalStatusSchema,
  occurredAt: z.string().datetime(),
  sourceUrl: z.string().url().optional(),
});

export const AnimalSnapshotSchema = z.object({
  id: z.string(),
  animalId: z.string(),
  capturedAt: z.string().datetime(),
  fingerprint: z.string(),
  animal: AnimalSchema,
});

export const AnimalSyncCountsSchema = z.object({
  listingOpenAnimals: z.number().int().nonnegative(),
  listingPendingAnimals: z.number().int().nonnegative(),
  eventsCreated: z.number().int().nonnegative(),
  snapshotsCreated: z.number().int().nonnegative(),
  matchedPendingAnimals: z.number().int().nonnegative(),
  totalOpenAnimals: z.number().int().nonnegative(),
  totalPendingAnimals: z.number().int().nonnegative(),
  totalUnlistedAnimals: z.number().int().nonnegative(),
  unresolvedPendingAnimals: z.number().int().nonnegative(),
});

export const AnimalSyncResultSchema = z.object({
  checkedAt: z.string().datetime(),
  sourceUrl: z.string().url(),
  hadChanges: z.boolean(),
  ranHeavySync: z.boolean(),
  message: z.string(),
  counts: AnimalSyncCountsSchema,
  events: AnimalEventSchema.array(),
});

export type Animal = z.infer<typeof AnimalSchema>;
export type AnimalSpecies = z.infer<typeof AnimalSpeciesSchema>;
export type AnimalStatus = z.infer<typeof AnimalStatusSchema>;
export type AnimalSex = z.infer<typeof AnimalSexSchema>;
export type AnimalEventType = z.infer<typeof AnimalEventTypeSchema>;
export type AnimalEvent = z.infer<typeof AnimalEventSchema>;
export type AnimalSnapshot = z.infer<typeof AnimalSnapshotSchema>;
export type AnimalSyncCounts = z.infer<typeof AnimalSyncCountsSchema>;
export type AnimalSyncResult = z.infer<typeof AnimalSyncResultSchema>;
