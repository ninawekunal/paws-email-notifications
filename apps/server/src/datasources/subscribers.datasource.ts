import {
  DEFAULT_SUBSCRIBER_PREFERENCES,
  SubscriberPreferencesSchema,
  SubscriberSchema,
  animalMatchesSubscriberPreferences,
  normalizeSubscriberPreferences,
  normalizeSubscriberSelectedAnimalIds,
  type CreateSubscriberInput,
  type Subscriber,
  type SubscriberAnimalNotificationStatus,
  type SubscriberPreferences,
  type UpdateSubscriberPreferencesInput,
  type UpdateSubscriberSelectedAnimalsInput,
} from "@paws/contracts";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db/runtime.js";
import {
  animalEvents,
  animals,
  notificationDeliveries,
  subscribers,
  subscriptions,
} from "../db/schema/index.js";
import { mapDbEventTypeToContract } from "./db-mappers.js";

type SubscriberRow = InferSelectModel<typeof subscribers>;
type SubscriptionRow = InferSelectModel<typeof subscriptions>;

const SubscriberMetadataSchema = z
  .object({
    notificationPreferences: SubscriberPreferencesSchema.optional(),
    selectedAnimalIds: z.array(z.string()).optional(),
  })
  .passthrough();

type SubscriberMetadata = z.infer<typeof SubscriberMetadataSchema>;

export const subscribersDatasource = {
  async list() {
    const db = getDb();
    const subscriberRows = await db.select().from(subscribers).orderBy(asc(subscribers.email));
    return hydrateSubscribers(subscriberRows);
  },

  async create(input: CreateSubscriberInput) {
    const db = getDb();
    const normalizedEmail = input.email.trim().toLowerCase();
    const preferences = normalizeSubscriberPreferences(input.preferences);
    const now = new Date();

    const existingRow = await db.query.subscribers.findFirst({
      where: eq(subscribers.email, normalizedEmail),
    });

    if (existingRow) {
      const existingMetadata = parseSubscriberMetadata(existingRow.metadataJson);
      const selectedAnimalIds = await pruneSelectedAnimalIdsForPreferences(
        existingMetadata.selectedAnimalIds,
        preferences,
      );
      const nextMetadata = buildMetadataJson(
        existingRow.metadataJson,
        preferences,
        selectedAnimalIds,
      );

      await db.transaction(async (tx) => {
        await tx
          .update(subscribers)
          .set({
            status: "active",
            doubleOptInConfirmedAt: existingRow.doubleOptInConfirmedAt ?? now,
            unsubscribedAt: null,
            metadataJson: nextMetadata,
            updatedAt: now,
          })
          .where(eq(subscribers.id, existingRow.id));

        await tx.delete(subscriptions).where(eq(subscriptions.subscriberId, existingRow.id));

        await tx.insert(subscriptions).values(buildSubscriptionRows(existingRow.id, preferences, now));
      });

      return this.getById(existingRow.id);
    }

    const insertedSubscriber = await db.transaction(async (tx) => {
      const [createdSubscriber] = await tx
        .insert(subscribers)
        .values({
          email: normalizedEmail,
          status: "active",
          doubleOptInConfirmedAt: now,
          metadataJson: buildMetadataJson({}, preferences, []),
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: subscribers.id,
        });

      await tx.insert(subscriptions).values(buildSubscriptionRows(createdSubscriber.id, preferences, now));

      return createdSubscriber;
    });

    return this.getById(insertedSubscriber.id);
  },

  async getById(id: string) {
    const db = getDb();
    const row = await db.query.subscribers.findFirst({
      where: eq(subscribers.id, id),
    });

    if (!row) {
      return undefined;
    }

    const [subscriber] = await hydrateSubscribers([row]);
    return subscriber;
  },

  async updatePreferences(id: string, input: UpdateSubscriberPreferencesInput) {
    const db = getDb();
    const existingRow = await db.query.subscribers.findFirst({
      where: eq(subscribers.id, id),
    });

    if (!existingRow) {
      return undefined;
    }

    const preferences = normalizeSubscriberPreferences(input.preferences);
    const existingMetadata = parseSubscriberMetadata(existingRow.metadataJson);
    const selectedAnimalIds = await pruneSelectedAnimalIdsForPreferences(
      existingMetadata.selectedAnimalIds,
      preferences,
    );
    const now = new Date();

    await db.transaction(async (tx) => {
      await tx
        .update(subscribers)
        .set({
          metadataJson: buildMetadataJson(existingRow.metadataJson, preferences, selectedAnimalIds),
          updatedAt: now,
        })
        .where(eq(subscribers.id, id));

      await tx.delete(subscriptions).where(eq(subscriptions.subscriberId, id));
      await tx.insert(subscriptions).values(buildSubscriptionRows(id, preferences, now));
    });

    return this.getById(id);
  },

  async updateSelectedAnimals(id: string, input: UpdateSubscriberSelectedAnimalsInput) {
    const db = getDb();
    const existingRow = await db.query.subscribers.findFirst({
      where: eq(subscribers.id, id),
    });

    if (!existingRow) {
      return undefined;
    }

    const existingMetadata = parseSubscriberMetadata(existingRow.metadataJson);
    const preferences = normalizeSubscriberPreferences(
      existingMetadata.notificationPreferences ?? DEFAULT_SUBSCRIBER_PREFERENCES,
    );
    const selectedAnimalIds = await assertSelectedAnimalIdsMatchPreferences(
      input.selectedAnimalIds,
      preferences,
    );

    await db
      .update(subscribers)
      .set({
        metadataJson: buildMetadataJson(existingRow.metadataJson, preferences, selectedAnimalIds),
        updatedAt: new Date(),
      })
      .where(eq(subscribers.id, id));

    return this.getById(id);
  },

  async delete(id: string) {
    const db = getDb();
    const existingRow = await db.query.subscribers.findFirst({
      where: eq(subscribers.id, id),
    });

    if (!existingRow) {
      return false;
    }

    await db.transaction(async (tx) => {
      await tx.delete(subscribers).where(eq(subscribers.id, id));
    });

    return true;
  },

  async sendNotification(id: string) {
    const db = getDb();
    const subscriber = await this.getById(id);

    if (!subscriber) {
      return false;
    }

    if (subscriber.selectedAnimalIds.length === 0) {
      return true;
    }

    const now = new Date();

    // Get the most recent animal event for each selected animal
    const animalIdToLatestEvent = new Map<string, string>();

    for (const animalId of subscriber.selectedAnimalIds) {
      const latestEvent = await db
        .select()
        .from(animalEvents)
        .innerJoin(animals, eq(animalEvents.animalId, animals.id))
        .where(eq(animals.externalId, animalId))
        .orderBy(desc(animalEvents.createdAt))
        .limit(1);

      if (latestEvent.length > 0) {
        animalIdToLatestEvent.set(animalId, latestEvent[0].animal_events.id);
      }
    }

    // Create notification delivery records for those events and update lastNotificationAt
    await db.transaction(async (tx) => {
      if (animalIdToLatestEvent.size > 0) {
        const values = Array.from(animalIdToLatestEvent.entries()).map(([_, eventId]) => ({
          animalEventId: eventId,
          subscriberId: id,
          status: "queued" as const,
          payloadJson: {},
          createdAt: now,
          updatedAt: now,
        }));

        await tx
          .insert(notificationDeliveries)
          .values(values)
          .onConflictDoNothing({
            target: [notificationDeliveries.animalEventId, notificationDeliveries.subscriberId],
          });
      }

      // Update subscriber's lastNotificationAt timestamp
      await tx
        .update(subscribers)
        .set({
          lastNotificationAt: now,
          updatedAt: now,
        })
        .where(eq(subscribers.id, id));
    });

    return true;
  },

  async replaceAll(nextSubscribers: Subscriber[]) {
    for (const subscriber of nextSubscribers) {
      const savedSubscriber = await this.create({
        email: subscriber.email,
        preferences: subscriber.preferences,
      });

      if (savedSubscriber && subscriber.selectedAnimalIds.length > 0) {
        await this.updateSelectedAnimals(savedSubscriber.id, {
          selectedAnimalIds: subscriber.selectedAnimalIds,
        });
      }
    }
  },
};

async function hydrateSubscribers(subscriberRows: SubscriberRow[]) {
  if (subscriberRows.length === 0) {
    return [];
  }

  const db = getDb();
  const subscriberIds = subscriberRows.map((row) => row.id);
  const subscriptionRows = await db
    .select()
    .from(subscriptions)
    .where(inArray(subscriptions.subscriberId, subscriberIds))
    .orderBy(asc(subscriptions.createdAt), asc(subscriptions.locationFilter));
  const deliveryRows = await db
    .select({
      subscriberId: notificationDeliveries.subscriberId,
      animalId: animals.externalId,
      deliveryStatus: notificationDeliveries.status,
      deliveredAt: notificationDeliveries.deliveredAt,
      lastAttemptedAt: notificationDeliveries.lastAttemptedAt,
      deliveryCreatedAt: notificationDeliveries.createdAt,
      deliveryUpdatedAt: notificationDeliveries.updatedAt,
      eventType: animalEvents.eventType,
      eventCreatedAt: animalEvents.createdAt,
    })
    .from(notificationDeliveries)
    .innerJoin(animalEvents, eq(notificationDeliveries.animalEventId, animalEvents.id))
    .innerJoin(animals, eq(animalEvents.animalId, animals.id))
    .where(inArray(notificationDeliveries.subscriberId, subscriberIds))
    .orderBy(desc(notificationDeliveries.updatedAt), desc(notificationDeliveries.createdAt));

  const subscriptionRowsBySubscriberId = groupSubscriptionRows(subscriptionRows);
  const notificationStatusesBySubscriberId = groupNotificationStatuses(deliveryRows);

  return subscriberRows.map((row) =>
    mapSubscriberRecord(
      row,
      subscriptionRowsBySubscriberId.get(row.id) ?? [],
      notificationStatusesBySubscriberId.get(row.id) ?? [],
    ),
  );
}

function mapSubscriberRecord(
  row: SubscriberRow,
  subscriptionRows: SubscriptionRow[],
  animalNotificationStatuses: SubscriberAnimalNotificationStatus[],
) {
  const metadata = parseSubscriberMetadata(row.metadataJson);
  const preferences = normalizeSubscriberPreferences({
    ...derivePreferencesFromSubscriptionRows(subscriptionRows),
    ...(metadata.notificationPreferences ?? {}),
  });

  return SubscriberSchema.parse({
    id: row.id,
    email: row.email,
    active: row.status === "active",
    status: row.status,
    preferences,
    selectedAnimalIds: normalizeSubscriberSelectedAnimalIds(metadata.selectedAnimalIds),
    animalNotificationStatuses,
    lastNotificationAt: row.lastNotificationAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function groupSubscriptionRows(rows: SubscriptionRow[]) {
  const rowsBySubscriberId = new Map<string, SubscriptionRow[]>();

  for (const row of rows) {
    const existingRows = rowsBySubscriberId.get(row.subscriberId) ?? [];
    existingRows.push(row);
    rowsBySubscriberId.set(row.subscriberId, existingRows);
  }

  return rowsBySubscriberId;
}

function groupNotificationStatuses(
  rows: Array<{
    subscriberId: string;
    animalId: string;
    deliveryStatus: (typeof notificationDeliveries.$inferSelect)["status"];
    deliveredAt: Date | null;
    lastAttemptedAt: Date | null;
    deliveryCreatedAt: Date;
    deliveryUpdatedAt: Date;
    eventType: (typeof animalEvents.$inferSelect)["eventType"];
    eventCreatedAt: Date;
  }>,
) {
  const statusesBySubscriberId = new Map<
    string,
    Map<string, SubscriberAnimalNotificationStatus & { sortTimestamp: number }>
  >();

  for (const row of rows) {
    const nextSortTimestamp = getLatestTimestamp(row);
    const subscriberStatuses = statusesBySubscriberId.get(row.subscriberId) ?? new Map();
    const currentStatus = subscriberStatuses.get(row.animalId);

    if (!currentStatus || nextSortTimestamp >= currentStatus.sortTimestamp) {
      subscriberStatuses.set(row.animalId, {
        animalId: row.animalId,
        deliveryStatus: row.deliveryStatus,
        deliveredAt: row.deliveredAt?.toISOString(),
        lastEventType: mapDbEventTypeToContract(row.eventType),
        sortTimestamp: nextSortTimestamp,
      });
      statusesBySubscriberId.set(row.subscriberId, subscriberStatuses);
    }
  }

  const normalizedStatuses = new Map<string, SubscriberAnimalNotificationStatus[]>();

  for (const [subscriberId, animalStatuses] of statusesBySubscriberId.entries()) {
    normalizedStatuses.set(
      subscriberId,
      [...animalStatuses.values()]
        .sort((left, right) => right.sortTimestamp - left.sortTimestamp)
        .map(({ sortTimestamp: _sortTimestamp, ...status }) => status),
    );
  }

  return normalizedStatuses;
}

function getLatestTimestamp(row: {
  deliveredAt: Date | null;
  lastAttemptedAt: Date | null;
  deliveryCreatedAt: Date;
  deliveryUpdatedAt: Date;
  eventCreatedAt: Date;
}) {
  return Math.max(
    row.deliveredAt?.getTime() ?? 0,
    row.lastAttemptedAt?.getTime() ?? 0,
    row.deliveryUpdatedAt.getTime(),
    row.deliveryCreatedAt.getTime(),
    row.eventCreatedAt.getTime(),
  );
}

function derivePreferencesFromSubscriptionRows(subscriptionRows: SubscriptionRow[]) {
  if (subscriptionRows.length === 0) {
    return DEFAULT_SUBSCRIBER_PREFERENCES;
  }

  const uniqueSpecies = [...new Set(subscriptionRows.map((row) => row.speciesFilter))];
  const statuses: SubscriberPreferences["statuses"] = [];

  if (subscriptionRows.some((row) => row.openNotificationsEnabled)) {
    statuses.push("open");
  }

  if (subscriptionRows.some((row) => row.pendingNotificationsEnabled)) {
    statuses.push("pending");
  }

  return normalizeSubscriberPreferences({
    ...DEFAULT_SUBSCRIBER_PREFERENCES,
    species: uniqueSpecies.length === 1 ? uniqueSpecies[0] : "all",
    locations: [
      ...new Set(
        subscriptionRows.flatMap((row) => (row.locationFilter ? [row.locationFilter] : [])),
      ),
    ],
    statuses: statuses.length > 0 ? statuses : DEFAULT_SUBSCRIBER_PREFERENCES.statuses,
  });
}

function parseSubscriberMetadata(value: Record<string, unknown>) {
  const parsedMetadata = SubscriberMetadataSchema.safeParse(value ?? {});
  return parsedMetadata.success ? parsedMetadata.data : {};
}

function buildMetadataJson(
  currentMetadataJson: Record<string, unknown>,
  preferences: SubscriberPreferences,
  selectedAnimalIds: string[],
) {
  const nextMetadata = isPlainObject(currentMetadataJson) ? { ...currentMetadataJson } : {};

  return {
    ...nextMetadata,
    notificationPreferences: preferences,
    selectedAnimalIds: normalizeSubscriberSelectedAnimalIds(selectedAnimalIds),
  };
}

function buildSubscriptionRows(
  subscriberId: string,
  preferences: SubscriberPreferences,
  timestamp: Date,
) {
  const normalizedPreferences = normalizeSubscriberPreferences(preferences);
  const locationFilters =
    normalizedPreferences.locations.length > 0
      ? normalizedPreferences.locations
      : [null];

  return locationFilters.map((locationFilter) => ({
    subscriberId,
    speciesFilter: normalizedPreferences.species,
    locationFilter,
    openNotificationsEnabled: normalizedPreferences.statuses.includes("open"),
    pendingNotificationsEnabled: normalizedPreferences.statuses.includes("pending"),
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

async function pruneSelectedAnimalIdsForPreferences(
  selectedAnimalIds: string[] | undefined,
  preferences: SubscriberPreferences,
) {
  const normalizedAnimalIds = normalizeSubscriberSelectedAnimalIds(selectedAnimalIds);

  if (normalizedAnimalIds.length === 0) {
    return [];
  }

  const availableAnimals = await getSelectableAnimalsById(preferences);
  return normalizedAnimalIds.filter((animalId) => availableAnimals.has(animalId));
}

async function assertSelectedAnimalIdsMatchPreferences(
  selectedAnimalIds: string[],
  preferences: SubscriberPreferences,
) {
  const normalizedAnimalIds = normalizeSubscriberSelectedAnimalIds(selectedAnimalIds);

  if (normalizedAnimalIds.length === 0) {
    return [];
  }

  const availableAnimals = await getSelectableAnimalsById(preferences);
  const invalidAnimalIds = normalizedAnimalIds.filter((animalId) => !availableAnimals.has(animalId));

  if (invalidAnimalIds.length > 0) {
    throw new Error(
      `Some selected animals do not match this recipient's filters: ${invalidAnimalIds.join(", ")}`,
    );
  }

  return normalizedAnimalIds;
}

async function getSelectableAnimalsById(preferences: SubscriberPreferences) {
  const db = getDb();
  const animalRows = await db
    .select({
      id: animals.externalId,
      species: animals.species,
      status: animals.status,
      breed: animals.breed,
      age: animals.ageLabel,
      location: animals.locationName,
      sex: animals.sex,
      spayedNeutered: animals.spayedNeutered,
    })
    .from(animals)
    .where(
      and(
        preferences.species === "all" ? undefined : eq(animals.species, preferences.species),
        preferences.statuses.length > 0 ? inArray(animals.status, preferences.statuses) : undefined,
      ),
    );

  return new Set(
    animalRows
      .filter((animal) =>
        animalMatchesSubscriberPreferences(
          {
            species: animal.species,
            status: animal.status,
            breed: animal.breed ?? undefined,
            age: animal.age ?? undefined,
            location: animal.location ?? undefined,
            sex: animal.sex === "male" || animal.sex === "female" ? animal.sex : undefined,
            spayedNeutered: animal.spayedNeutered ?? undefined,
          },
          preferences,
        ),
      )
      .map((animal) => animal.id),
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
