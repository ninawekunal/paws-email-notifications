import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  animalEventProcessingStatusEnum,
  animalEventTypeEnum,
  animalScopeEnum,
  animalSpeciesEnum,
  animalStatusEnum,
  notificationDeliveryStatusEnum,
  scraperRuleTypeEnum,
  subscriberStatusEnum,
} from "./enums.js";

export const animals = pgTable(
  "animals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    externalId: text("external_id").notNull(),
    species: animalSpeciesEnum("species").notNull(),
    name: text("name").notNull(),
    status: animalStatusEnum("status").notNull().default("open"),
    breed: text("breed"),
    ageLabel: text("age_label"),
    sex: text("sex"),
    spayedNeutered: boolean("spayed_neutered"),
    locationName: text("location_name"),
    detailUrl: text("detail_url").notNull(),
    primaryImageUrl: text("primary_image_url"),
    description: text("description"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    externalIdUniqueIndex: uniqueIndex("animals_external_id_uidx").on(table.externalId),
    detailUrlUniqueIndex: uniqueIndex("animals_detail_url_uidx").on(table.detailUrl),
    speciesStatusIndex: index("animals_species_status_idx").on(table.species, table.status),
    lastSeenAtIndex: index("animals_last_seen_at_idx").on(table.lastSeenAt),
  }),
);

export const animalSnapshots = pgTable(
  "animal_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    animalId: uuid("animal_id")
      .notNull()
      .references(() => animals.id, { onDelete: "cascade" }),
    status: animalStatusEnum("status").notNull(),
    sourceUrl: text("source_url").notNull(),
    primaryImageUrl: text("primary_image_url"),
    snapshotHash: text("snapshot_hash").notNull(),
    snapshotJson: jsonb("snapshot_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    scrapedAt: timestamp("scraped_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    animalScrapedAtIndex: index("animal_snapshots_animal_scraped_at_idx").on(
      table.animalId,
      table.scrapedAt,
    ),
    animalSnapshotHashUniqueIndex: uniqueIndex("animal_snapshots_animal_hash_uidx").on(
      table.animalId,
      table.snapshotHash,
    ),
  }),
);

export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    status: subscriberStatusEnum("status").notNull().default("pending_verification"),
    doubleOptInConfirmedAt: timestamp("double_opt_in_confirmed_at", {
      withTimezone: true,
    }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    lastNotificationAt: timestamp("last_notification_at", { withTimezone: true }),
    metadataJson: jsonb("metadata_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    emailUniqueIndex: uniqueIndex("subscribers_email_uidx").on(table.email),
    statusIndex: index("subscribers_status_idx").on(table.status),
  }),
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subscriberId: uuid("subscriber_id")
      .notNull()
      .references(() => subscribers.id, { onDelete: "cascade" }),
    speciesFilter: animalScopeEnum("species_filter").notNull().default("all"),
    locationFilter: text("location_filter"),
    openNotificationsEnabled: boolean("open_notifications_enabled").notNull().default(true),
    pendingNotificationsEnabled: boolean("pending_notifications_enabled")
      .notNull()
      .default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    subscriberSpeciesLocationUniqueIndex: uniqueIndex("subscriptions_scope_uidx").on(
      table.subscriberId,
      table.speciesFilter,
      sql`coalesce(${table.locationFilter}, '')`,
    ),
    subscriberIndex: index("subscriptions_subscriber_id_idx").on(table.subscriberId),
  }),
);

export const scraperRules = pgTable(
  "scraper_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    ruleType: scraperRuleTypeEnum("rule_type").notNull().default("scrape"),
    species: animalScopeEnum("species").notNull().default("all"),
    cron: text("cron").notNull(),
    timezone: text("timezone").notNull().default("America/Los_Angeles"),
    enabled: boolean("enabled").notNull().default(true),
    configJson: jsonb("config_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    lastRunAt: timestamp("last_run_at", { withTimezone: true }),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    nameUniqueIndex: uniqueIndex("scraper_rules_name_uidx").on(table.name),
    enabledNextRunIndex: index("scraper_rules_enabled_next_run_idx").on(
      table.enabled,
      table.nextRunAt,
    ),
  }),
);

export const animalEvents = pgTable(
  "animal_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    animalId: uuid("animal_id")
      .notNull()
      .references(() => animals.id, { onDelete: "cascade" }),
    eventType: animalEventTypeEnum("event_type").notNull(),
    processingStatus: animalEventProcessingStatusEnum("processing_status")
      .notNull()
      .default("pending"),
    dedupeKey: text("dedupe_key").notNull(),
    payloadJson: jsonb("payload_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => ({
    dedupeKeyUniqueIndex: uniqueIndex("animal_events_dedupe_key_uidx").on(table.dedupeKey),
    statusCreatedAtIndex: index("animal_events_status_created_at_idx").on(
      table.processingStatus,
      table.createdAt,
    ),
    animalCreatedAtIndex: index("animal_events_animal_created_at_idx").on(
      table.animalId,
      table.createdAt,
    ),
  }),
);

export const notificationDeliveries = pgTable(
  "notification_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    animalEventId: uuid("animal_event_id")
      .notNull()
      .references(() => animalEvents.id, { onDelete: "cascade" }),
    subscriberId: uuid("subscriber_id")
      .notNull()
      .references(() => subscribers.id, { onDelete: "cascade" }),
    status: notificationDeliveryStatusEnum("status").notNull().default("queued"),
    provider: text("provider"),
    providerMessageId: text("provider_message_id"),
    attemptCount: integer("attempt_count").notNull().default(0),
    lastAttemptedAt: timestamp("last_attempted_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    payloadJson: jsonb("payload_json")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    animalEventSubscriberUniqueIndex: uniqueIndex("notification_deliveries_event_subscriber_uidx").on(
      table.animalEventId,
      table.subscriberId,
    ),
    statusCreatedAtIndex: index("notification_deliveries_status_created_at_idx").on(
      table.status,
      table.createdAt,
    ),
    subscriberIndex: index("notification_deliveries_subscriber_id_idx").on(table.subscriberId),
  }),
);
