CREATE EXTENSION IF NOT EXISTS "pgcrypto";--> statement-breakpoint
CREATE TYPE "public"."animal_event_processing_status" AS ENUM('pending', 'processing', 'processed', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."animal_event_type" AS ENUM('animal_opened', 'animal_pending', 'animal_updated', 'animal_unlisted');--> statement-breakpoint
CREATE TYPE "public"."animal_scope" AS ENUM('cat', 'dog', 'all');--> statement-breakpoint
CREATE TYPE "public"."animal_species" AS ENUM('cat', 'dog');--> statement-breakpoint
CREATE TYPE "public"."animal_status" AS ENUM('open', 'pending', 'adopted', 'unlisted');--> statement-breakpoint
CREATE TYPE "public"."notification_delivery_status" AS ENUM('queued', 'sending', 'sent', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."scraper_rule_type" AS ENUM('scrape', 'notify');--> statement-breakpoint
CREATE TYPE "public"."subscriber_status" AS ENUM('pending_verification', 'active', 'unsubscribed', 'bounced');--> statement-breakpoint
CREATE TABLE "animal_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"event_type" "animal_event_type" NOT NULL,
	"processing_status" "animal_event_processing_status" DEFAULT 'pending' NOT NULL,
	"dedupe_key" text NOT NULL,
	"payload_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "animal_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_id" uuid NOT NULL,
	"status" "animal_status" NOT NULL,
	"source_url" text NOT NULL,
	"primary_image_url" text,
	"snapshot_hash" text NOT NULL,
	"snapshot_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"scraped_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "animals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_id" text NOT NULL,
	"species" "animal_species" NOT NULL,
	"name" text NOT NULL,
	"status" "animal_status" DEFAULT 'open' NOT NULL,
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
--> statement-breakpoint
CREATE TABLE "notification_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"animal_event_id" uuid NOT NULL,
	"subscriber_id" uuid NOT NULL,
	"status" "notification_delivery_status" DEFAULT 'queued' NOT NULL,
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
--> statement-breakpoint
CREATE TABLE "scraper_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"rule_type" "scraper_rule_type" DEFAULT 'scrape' NOT NULL,
	"species" "animal_scope" DEFAULT 'all' NOT NULL,
	"cron" text NOT NULL,
	"timezone" text DEFAULT 'America/Los_Angeles' NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"config_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"last_run_at" timestamp with time zone,
	"next_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscribers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"status" "subscriber_status" DEFAULT 'pending_verification' NOT NULL,
	"double_opt_in_confirmed_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	"last_notification_at" timestamp with time zone,
	"metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subscriber_id" uuid NOT NULL,
	"species_filter" "animal_scope" DEFAULT 'all' NOT NULL,
	"location_filter" text,
	"open_notifications_enabled" boolean DEFAULT true NOT NULL,
	"pending_notifications_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "animal_events" ADD CONSTRAINT "animal_events_animal_id_animals_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "animal_snapshots" ADD CONSTRAINT "animal_snapshots_animal_id_animals_id_fk" FOREIGN KEY ("animal_id") REFERENCES "public"."animals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_animal_event_id_animal_events_id_fk" FOREIGN KEY ("animal_event_id") REFERENCES "public"."animal_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_subscriber_id_subscribers_id_fk" FOREIGN KEY ("subscriber_id") REFERENCES "public"."subscribers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "animal_events_dedupe_key_uidx" ON "animal_events" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "animal_events_status_created_at_idx" ON "animal_events" USING btree ("processing_status","created_at");--> statement-breakpoint
CREATE INDEX "animal_events_animal_created_at_idx" ON "animal_events" USING btree ("animal_id","created_at");--> statement-breakpoint
CREATE INDEX "animal_snapshots_animal_scraped_at_idx" ON "animal_snapshots" USING btree ("animal_id","scraped_at");--> statement-breakpoint
CREATE UNIQUE INDEX "animal_snapshots_animal_hash_uidx" ON "animal_snapshots" USING btree ("animal_id","snapshot_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "animals_external_id_uidx" ON "animals" USING btree ("external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "animals_detail_url_uidx" ON "animals" USING btree ("detail_url");--> statement-breakpoint
CREATE INDEX "animals_species_status_idx" ON "animals" USING btree ("species","status");--> statement-breakpoint
CREATE INDEX "animals_last_seen_at_idx" ON "animals" USING btree ("last_seen_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_deliveries_event_subscriber_uidx" ON "notification_deliveries" USING btree ("animal_event_id","subscriber_id");--> statement-breakpoint
CREATE INDEX "notification_deliveries_status_created_at_idx" ON "notification_deliveries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "notification_deliveries_subscriber_id_idx" ON "notification_deliveries" USING btree ("subscriber_id");--> statement-breakpoint
CREATE UNIQUE INDEX "scraper_rules_name_uidx" ON "scraper_rules" USING btree ("name");--> statement-breakpoint
CREATE INDEX "scraper_rules_enabled_next_run_idx" ON "scraper_rules" USING btree ("enabled","next_run_at");--> statement-breakpoint
CREATE UNIQUE INDEX "subscribers_email_uidx" ON "subscribers" USING btree ("email");--> statement-breakpoint
CREATE INDEX "subscribers_status_idx" ON "subscribers" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_scope_uidx" ON "subscriptions" USING btree ("subscriber_id","species_filter",coalesce("location_filter", ''));--> statement-breakpoint
CREATE INDEX "subscriptions_subscriber_id_idx" ON "subscriptions" USING btree ("subscriber_id");
