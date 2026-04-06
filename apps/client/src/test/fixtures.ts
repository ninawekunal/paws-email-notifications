import type {
  Animal,
  AnimalEvent,
  AnimalSyncResult,
  NotificationDeliveryStatus,
  ScraperRule,
  Subscriber,
  SubscriberPreferences,
} from "@paws/contracts";
import { DEFAULT_SUBSCRIBER_PREFERENCES } from "@paws/contracts";

export function createAnimal(overrides: Partial<Animal> = {}): Animal {
  return {
    age: "2 years",
    breed: "Domestic Shorthair",
    color: "Calico",
    description: "A social cat who loves windowsills and afternoon naps.",
    firstSeenAt: "2026-04-01T12:00:00.000Z",
    id: "animal-1",
    imageUrl: "https://example.com/images/miso.jpg",
    imageUrls: ["https://example.com/images/miso.jpg"],
    lastSeenAt: "2026-04-03T18:30:00.000Z",
    location: "Seattle",
    name: "Miso",
    size: "Medium",
    sourceUrl: "https://example.com/paws/miso",
    spayedNeutered: true,
    species: "cat",
    sex: "female",
    status: "open",
    ...overrides,
  };
}

export function createSubscriberPreferences(
  overrides: Partial<SubscriberPreferences> = {},
): SubscriberPreferences {
  return {
    ...DEFAULT_SUBSCRIBER_PREFERENCES,
    ...overrides,
  };
}

export function createSubscriberNotificationStatus(
  overrides: Partial<Subscriber["animalNotificationStatuses"][number]> = {},
) {
  return {
    animalId: "animal-1",
    deliveredAt: "2026-04-03T18:30:00.000Z",
    deliveryStatus: "sent" as NotificationDeliveryStatus,
    lastEventType: "ANIMAL_UPDATED" as const,
    ...overrides,
  };
}

export function createSubscriber(overrides: Partial<Subscriber> = {}): Subscriber {
  const { preferences, ...restOverrides } = overrides;

  return {
    active: true,
    animalNotificationStatuses: [],
    createdAt: "2026-04-01T12:00:00.000Z",
    email: "adopter@example.com",
    id: "subscriber-1",
    lastNotificationAt: "2026-04-03T18:30:00.000Z",
    preferences: createSubscriberPreferences(preferences),
    selectedAnimalIds: [],
    status: "active",
    updatedAt: "2026-04-03T18:30:00.000Z",
    ...restOverrides,
  };
}

export function createScraperRule(overrides: Partial<ScraperRule> = {}): ScraperRule {
  return {
    cron: "0 9 * * *",
    enabled: true,
    id: "rule-1",
    species: "cat",
    timezone: "America/Los_Angeles",
    ...overrides,
  };
}

export function createAnimalEvent(overrides: Partial<AnimalEvent> = {}): AnimalEvent {
  return {
    animalId: "animal-1",
    animalName: "Miso",
    currentStatus: "open",
    eventType: "ANIMAL_UPDATED",
    id: "event-1",
    occurredAt: "2026-04-03T18:30:00.000Z",
    species: "cat",
    ...overrides,
  };
}

export function createAnimalSyncResult(
  overrides: Partial<AnimalSyncResult> = {},
): AnimalSyncResult {
  return {
    checkedAt: "2026-04-04T00:00:00.000Z",
    counts: {
      eventsCreated: 1,
      listingOpenAnimals: 3,
      listingPendingAnimals: 1,
      matchedPendingAnimals: 1,
      snapshotsCreated: 3,
      totalOpenAnimals: 3,
      totalPendingAnimals: 1,
      totalUnlistedAnimals: 0,
      unresolvedPendingAnimals: 0,
    },
    events: [createAnimalEvent()],
    hadChanges: true,
    message: "Synced 3 animals from PAWS.",
    ranHeavySync: true,
    sourceUrl: "https://example.com/paws",
    ...overrides,
  };
}

export function createDeferred<T>() {
  let reject!: (reason?: unknown) => void;
  let resolve!: (value: T | PromiseLike<T>) => void;

  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return {
    promise,
    reject,
    resolve,
  };
}
