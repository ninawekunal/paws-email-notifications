-- paws_app_schema.sql
--
-- Purpose:
--   Create a clean, isolated schema for this repo's database objects so you can
--   point the Lambda at it without colliding with existing `public.*` tables/enums.
--
-- How to use:
--   1) Run this SQL against your Neon database.
--   2) Update your Lambda DATABASE_URL to set `search_path=paws_app,public`.
--
-- Notes:
--   - This schema mirrors apps/server/drizzle/0000_demonic_purple_man.sql but is
--     namespaced under `paws_app`.
--   - The Lambda code issues unqualified queries like `from "animals"`. With
--     `search_path=paws_app,public`, they resolve to `paws_app.animals`.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE SCHEMA IF NOT EXISTS paws_app;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'animal_event_processing_status' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."animal_event_processing_status" AS ENUM('pending', 'processing', 'processed', 'failed', 'skipped');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'animal_event_type' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."animal_event_type" AS ENUM('animal_opened', 'animal_pending', 'animal_updated', 'animal_unlisted');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'animal_scope' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."animal_scope" AS ENUM('cat', 'dog', 'all');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'animal_species' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."animal_species" AS ENUM('cat', 'dog');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'animal_status' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."animal_status" AS ENUM('open', 'pending', 'adopted', 'unlisted');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'notification_delivery_status' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."notification_delivery_status" AS ENUM('queued', 'sending', 'sent', 'failed', 'skipped');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'scraper_rule_type' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."scraper_rule_type" AS ENUM('scrape', 'notify');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'subscriber_status' AND n.nspname = 'paws_app') THEN
    CREATE TYPE "paws_app"."subscriber_status" AS ENUM('pending_verification', 'active', 'unsubscribed', 'bounced');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "paws_app"."animals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "external_id" text NOT NULL,
  "species" "paws_app"."animal_species" NOT NULL,
  "name" text NOT NULL,
  "status" "paws_app"."animal_status" DEFAULT 'open' NOT NULL,
  "breed" text,
  "age_label" text,
  "sex" text,
  "spayed_neutered" boolean,
  "location_name" text,
  "detail_url" text NOT NULL,
  "primary_image_url" text,
  "description" text,
  "first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "paws_app"."animal_snapshots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "animal_id" uuid NOT NULL,
  "status" "paws_app"."animal_status" NOT NULL,
  "source_url" text NOT NULL,
  "primary_image_url" text,
  "snapshot_hash" text NOT NULL,
  "snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "scraped_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "paws_app"."animal_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "animal_id" uuid NOT NULL,
  "event_type" "paws_app"."animal_event_type" NOT NULL,
  "processing_status" "paws_app"."animal_event_processing_status" DEFAULT 'pending' NOT NULL,
  "dedupe_key" text NOT NULL,
  "payload_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "processed_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "paws_app"."subscribers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "status" "paws_app"."subscriber_status" DEFAULT 'pending_verification' NOT NULL,
  "double_opt_in_confirmed_at" timestamp with time zone,
  "unsubscribed_at" timestamp with time zone,
  "last_notification_at" timestamp with time zone,
  "metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "paws_app"."subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "subscriber_id" uuid NOT NULL,
  "species_filter" "paws_app"."animal_scope" DEFAULT 'all' NOT NULL,
  "location_filter" text,
  "open_notifications_enabled" boolean DEFAULT true NOT NULL,
  "pending_notifications_enabled" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "paws_app"."scraper_rules" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "rule_type" "paws_app"."scraper_rule_type" DEFAULT 'scrape' NOT NULL,
  "species" "paws_app"."animal_scope" DEFAULT 'all' NOT NULL,
  "cron" text NOT NULL,
  "timezone" text DEFAULT 'America/Los_Angeles' NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "config_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "last_run_at" timestamp with time zone,
  "next_run_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "paws_app"."notification_deliveries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "animal_event_id" uuid NOT NULL,
  "subscriber_id" uuid NOT NULL,
  "status" "paws_app"."notification_delivery_status" DEFAULT 'queued' NOT NULL,
  "provider" text,
  "provider_message_id" text,
  "attempt_count" integer DEFAULT 0 NOT NULL,
  "last_attempted_at" timestamp with time zone,
  "delivered_at" timestamp with time zone,
  "failure_reason" text,
  "payload_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

-- Foreign keys
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'animal_events_animal_id_animals_id_fk' AND connamespace = 'paws_app'::regnamespace) THEN
    ALTER TABLE "paws_app"."animal_events"
      ADD CONSTRAINT "animal_events_animal_id_animals_id_fk"
      FOREIGN KEY ("animal_id") REFERENCES "paws_app"."animals"("id")
      ON DELETE cascade;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'animal_snapshots_animal_id_animals_id_fk' AND connamespace = 'paws_app'::regnamespace) THEN
    ALTER TABLE "paws_app"."animal_snapshots"
      ADD CONSTRAINT "animal_snapshots_animal_id_animals_id_fk"
      FOREIGN KEY ("animal_id") REFERENCES "paws_app"."animals"("id")
      ON DELETE cascade;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notification_deliveries_animal_event_id_animal_events_id_fk' AND connamespace = 'paws_app'::regnamespace) THEN
    ALTER TABLE "paws_app"."notification_deliveries"
      ADD CONSTRAINT "notification_deliveries_animal_event_id_animal_events_id_fk"
      FOREIGN KEY ("animal_event_id") REFERENCES "paws_app"."animal_events"("id")
      ON DELETE cascade;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notification_deliveries_subscriber_id_subscribers_id_fk' AND connamespace = 'paws_app'::regnamespace) THEN
    ALTER TABLE "paws_app"."notification_deliveries"
      ADD CONSTRAINT "notification_deliveries_subscriber_id_subscribers_id_fk"
      FOREIGN KEY ("subscriber_id") REFERENCES "paws_app"."subscribers"("id")
      ON DELETE cascade;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_subscriber_id_subscribers_id_fk' AND connamespace = 'paws_app'::regnamespace) THEN
    ALTER TABLE "paws_app"."subscriptions"
      ADD CONSTRAINT "subscriptions_subscriber_id_subscribers_id_fk"
      FOREIGN KEY ("subscriber_id") REFERENCES "paws_app"."subscribers"("id")
      ON DELETE cascade;
  END IF;
END $$;

-- Indexes
CREATE UNIQUE INDEX IF NOT EXISTS "animal_events_dedupe_key_uidx" ON "paws_app"."animal_events" ("dedupe_key");
CREATE INDEX IF NOT EXISTS "animal_events_status_created_at_idx" ON "paws_app"."animal_events" ("processing_status","created_at");
CREATE INDEX IF NOT EXISTS "animal_events_animal_created_at_idx" ON "paws_app"."animal_events" ("animal_id","created_at");

CREATE INDEX IF NOT EXISTS "animal_snapshots_animal_scraped_at_idx" ON "paws_app"."animal_snapshots" ("animal_id","scraped_at");
CREATE UNIQUE INDEX IF NOT EXISTS "animal_snapshots_animal_hash_uidx" ON "paws_app"."animal_snapshots" ("animal_id","snapshot_hash");

CREATE UNIQUE INDEX IF NOT EXISTS "animals_external_id_uidx" ON "paws_app"."animals" ("external_id");
CREATE UNIQUE INDEX IF NOT EXISTS "animals_detail_url_uidx" ON "paws_app"."animals" ("detail_url");
CREATE INDEX IF NOT EXISTS "animals_species_status_idx" ON "paws_app"."animals" ("species","status");
CREATE INDEX IF NOT EXISTS "animals_last_seen_at_idx" ON "paws_app"."animals" ("last_seen_at");

CREATE UNIQUE INDEX IF NOT EXISTS "notification_deliveries_event_subscriber_uidx" ON "paws_app"."notification_deliveries" ("animal_event_id","subscriber_id");
CREATE INDEX IF NOT EXISTS "notification_deliveries_status_created_at_idx" ON "paws_app"."notification_deliveries" ("status","created_at");
CREATE INDEX IF NOT EXISTS "notification_deliveries_subscriber_id_idx" ON "paws_app"."notification_deliveries" ("subscriber_id");

CREATE UNIQUE INDEX IF NOT EXISTS "scraper_rules_name_uidx" ON "paws_app"."scraper_rules" ("name");
CREATE INDEX IF NOT EXISTS "scraper_rules_enabled_next_run_idx" ON "paws_app"."scraper_rules" ("enabled","next_run_at");

CREATE UNIQUE INDEX IF NOT EXISTS "subscribers_email_uidx" ON "paws_app"."subscribers" ("email");
CREATE INDEX IF NOT EXISTS "subscribers_status_idx" ON "paws_app"."subscribers" ("status");

CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_scope_uidx" ON "paws_app"."subscriptions" ("subscriber_id","species_filter",(coalesce("location_filter", '')));
CREATE INDEX IF NOT EXISTS "subscriptions_subscriber_id_idx" ON "paws_app"."subscriptions" ("subscriber_id");

