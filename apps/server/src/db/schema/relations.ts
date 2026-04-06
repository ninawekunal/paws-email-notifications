import { relations } from "drizzle-orm";
import {
  animalEvents,
  animals,
  animalSnapshots,
  notificationDeliveries,
  subscribers,
  subscriptions,
} from "./tables.js";

export const animalsRelations = relations(animals, ({ many }) => ({
  snapshots: many(animalSnapshots),
  events: many(animalEvents),
}));

export const animalSnapshotsRelations = relations(animalSnapshots, ({ one }) => ({
  animal: one(animals, {
    fields: [animalSnapshots.animalId],
    references: [animals.id],
  }),
}));

export const subscribersRelations = relations(subscribers, ({ many }) => ({
  subscriptions: many(subscriptions),
  notificationDeliveries: many(notificationDeliveries),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  subscriber: one(subscribers, {
    fields: [subscriptions.subscriberId],
    references: [subscribers.id],
  }),
}));

export const animalEventsRelations = relations(animalEvents, ({ one, many }) => ({
  animal: one(animals, {
    fields: [animalEvents.animalId],
    references: [animals.id],
  }),
  notificationDeliveries: many(notificationDeliveries),
}));

export const notificationDeliveriesRelations = relations(notificationDeliveries, ({ one }) => ({
  animalEvent: one(animalEvents, {
    fields: [notificationDeliveries.animalEventId],
    references: [animalEvents.id],
  }),
  subscriber: one(subscribers, {
    fields: [notificationDeliveries.subscriberId],
    references: [subscribers.id],
  }),
}));
