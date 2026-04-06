import { z } from "zod";
import {
  AnimalEventTypeSchema,
  AnimalSexSchema,
  AnimalSpeciesSchema,
  AnimalStatusSchema,
  type Animal,
} from "./animal.js";

const defaultSubscriberPreferencesValues = {
  species: "all",
  breeds: [] as string[],
  ages: [] as string[],
  locations: [] as string[],
  sexes: [] as Array<z.infer<typeof AnimalSexSchema>>,
  statuses: ["open", "pending"] as Array<z.infer<typeof AnimalStatusSchema>>,
  spayedNeutered: "any",
} as const;

export const SubscriberStatusSchema = z.enum([
  "pending_verification",
  "active",
  "unsubscribed",
  "bounced",
]);
export const SubscriberSpeciesPreferenceSchema = z.enum([
  "all",
  ...AnimalSpeciesSchema.options,
]);
export const SubscriberSpayedNeuteredPreferenceSchema = z.enum(["any", "yes", "no"]);
export const NotificationDeliveryStatusSchema = z.enum([
  "queued",
  "sending",
  "sent",
  "failed",
  "skipped",
]);

export const SubscriberPreferencesSchema = z.object({
  species: SubscriberSpeciesPreferenceSchema.default(defaultSubscriberPreferencesValues.species),
  breeds: z.array(z.string().trim().min(1)).default(defaultSubscriberPreferencesValues.breeds),
  ages: z.array(z.string().trim().min(1)).default(defaultSubscriberPreferencesValues.ages),
  locations: z
    .array(z.string().trim().min(1))
    .default(defaultSubscriberPreferencesValues.locations),
  sexes: z.array(AnimalSexSchema).default(defaultSubscriberPreferencesValues.sexes),
  statuses: z.array(AnimalStatusSchema).default(defaultSubscriberPreferencesValues.statuses),
  spayedNeutered: SubscriberSpayedNeuteredPreferenceSchema.default(
    defaultSubscriberPreferencesValues.spayedNeutered,
  ),
});

export const SubscriberAnimalNotificationStatusSchema = z.object({
  animalId: z.string(),
  deliveryStatus: NotificationDeliveryStatusSchema,
  deliveredAt: z.string().datetime().optional(),
  lastEventType: AnimalEventTypeSchema.optional(),
});

export const SubscriberSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  active: z.boolean().default(true),
  status: SubscriberStatusSchema.default("active"),
  preferences: SubscriberPreferencesSchema.default(defaultSubscriberPreferencesValues),
  selectedAnimalIds: z.array(z.string()).default([]),
  animalNotificationStatuses: z.array(SubscriberAnimalNotificationStatusSchema).default([]),
  lastNotificationAt: z.string().datetime().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});

export const CreateSubscriberInputSchema = z.object({
  email: z.string().email(),
  preferences: SubscriberPreferencesSchema.default(defaultSubscriberPreferencesValues),
});

export const UpdateSubscriberPreferencesInputSchema = z.object({
  preferences: SubscriberPreferencesSchema,
});

export const UpdateSubscriberSelectedAnimalsInputSchema = z.object({
  selectedAnimalIds: z.array(z.string()).default([]),
});

export type Subscriber = z.infer<typeof SubscriberSchema>;
export type SubscriberStatus = z.infer<typeof SubscriberStatusSchema>;
export type SubscriberSpeciesPreference = z.infer<typeof SubscriberSpeciesPreferenceSchema>;
export type SubscriberSpayedNeuteredPreference = z.infer<
  typeof SubscriberSpayedNeuteredPreferenceSchema
>;
export type NotificationDeliveryStatus = z.infer<typeof NotificationDeliveryStatusSchema>;
export type SubscriberPreferences = z.infer<typeof SubscriberPreferencesSchema>;
export type SubscriberAnimalNotificationStatus = z.infer<
  typeof SubscriberAnimalNotificationStatusSchema
>;
export type CreateSubscriberInput = z.infer<typeof CreateSubscriberInputSchema>;
export type UpdateSubscriberPreferencesInput = z.infer<
  typeof UpdateSubscriberPreferencesInputSchema
>;
export type UpdateSubscriberSelectedAnimalsInput = z.infer<
  typeof UpdateSubscriberSelectedAnimalsInputSchema
>;

export const DEFAULT_SUBSCRIBER_PREFERENCES = SubscriberPreferencesSchema.parse(
  defaultSubscriberPreferencesValues,
);

export function normalizeSubscriberPreferences(
  value: Partial<SubscriberPreferences> | SubscriberPreferences | null | undefined,
) {
  return SubscriberPreferencesSchema.parse({
    ...DEFAULT_SUBSCRIBER_PREFERENCES,
    ...(value ?? {}),
    breeds: normalizeStringList(value?.breeds),
    ages: normalizeStringList(value?.ages),
    locations: normalizeStringList(value?.locations),
    sexes: normalizeEnumList(value?.sexes, AnimalSexSchema),
    statuses: normalizeEnumList(value?.statuses, AnimalStatusSchema),
  });
}

export function normalizeSubscriberSelectedAnimalIds(
  animalIds: string[] | null | undefined,
) {
  return [...new Set((animalIds ?? []).map((animalId) => animalId.trim()).filter(Boolean))];
}

export function animalMatchesSubscriberPreferences(
  animal: Pick<Animal, "age" | "breed" | "location" | "sex" | "spayedNeutered" | "species" | "status">,
  preferences: SubscriberPreferences,
) {
  const normalizedPreferences = normalizeSubscriberPreferences(preferences);

  if (
    normalizedPreferences.species !== "all" &&
    animal.species !== normalizedPreferences.species
  ) {
    return false;
  }

  if (
    normalizedPreferences.statuses.length > 0 &&
    !normalizedPreferences.statuses.includes(animal.status)
  ) {
    return false;
  }

  if (!matchesTextFilter(animal.breed, normalizedPreferences.breeds)) {
    return false;
  }

  if (!matchesTextFilter(animal.age, normalizedPreferences.ages)) {
    return false;
  }

  if (!matchesTextFilter(animal.location, normalizedPreferences.locations)) {
    return false;
  }

  if (
    normalizedPreferences.sexes.length > 0 &&
    (!animal.sex || !normalizedPreferences.sexes.includes(animal.sex))
  ) {
    return false;
  }

  if (normalizedPreferences.spayedNeutered === "yes" && animal.spayedNeutered !== true) {
    return false;
  }

  if (normalizedPreferences.spayedNeutered === "no" && animal.spayedNeutered !== false) {
    return false;
  }

  return true;
}

function matchesTextFilter(value: string | undefined, filters: string[]) {
  if (filters.length === 0) {
    return true;
  }

  const normalizedValue = normalizeTextValue(value);

  if (!normalizedValue) {
    return false;
  }

  return filters.some((filter) => normalizedValue.includes(normalizeTextValue(filter)));
}

function normalizeStringList(values: string[] | null | undefined) {
  return [...new Set((values ?? []).map((value) => value.trim()).filter(Boolean))];
}

function normalizeEnumList<const T extends string>(
  values: T[] | null | undefined,
  schema: z.ZodEnum<[T, ...T[]]>,
) {
  return [...new Set(values ?? [])].filter((value): value is T => schema.safeParse(value).success);
}

function normalizeTextValue(value: string | undefined) {
  return value?.trim().toLowerCase() ?? "";
}
