import { pgEnum } from "drizzle-orm/pg-core";

export const animalSpeciesEnum = pgEnum("animal_species", ["cat", "dog"]);
export const animalStatusEnum = pgEnum("animal_status", [
  "open",
  "pending",
  "adopted",
  "unlisted",
]);

export const subscriberStatusEnum = pgEnum("subscriber_status", [
  "pending_verification",
  "active",
  "unsubscribed",
  "bounced",
]);

export const animalScopeEnum = pgEnum("animal_scope", ["cat", "dog", "all"]);
export const scraperRuleTypeEnum = pgEnum("scraper_rule_type", ["scrape", "notify"]);

export const animalEventTypeEnum = pgEnum("animal_event_type", [
  "animal_opened",
  "animal_pending",
  "animal_updated",
  "animal_unlisted",
]);

export const animalEventProcessingStatusEnum = pgEnum("animal_event_processing_status", [
  "pending",
  "processing",
  "processed",
  "failed",
  "skipped",
]);

export const notificationDeliveryStatusEnum = pgEnum("notification_delivery_status", [
  "queued",
  "sending",
  "sent",
  "failed",
  "skipped",
]);
