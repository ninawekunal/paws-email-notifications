import Boom from "@hapi/boom";
import type { ServerRoute } from "@hapi/hapi";
import { DEFAULT_SUBSCRIBER_PREFERENCES } from "@paws/contracts";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db/runtime.js";
import { subscribers } from "../db/schema/index.js";
import { subscriberStore } from "../stores/subscriber.store.js";

const SeedSubscriberStatusSchema = z
  .enum(["ACTIVE", "PAUSED", "UNSUBSCRIBED", "BOUNCED"])
  .optional();

const SeedSubscriberSchema = z.object({
  email: z.string().email(),
  status: SeedSubscriberStatusSchema,
  email_verified: z.boolean().optional(),
  timezone: z.string().trim().min(1).optional(),
  preferred_send_hour: z.number().int().min(0).max(23).optional(),
});

const SeedSubscribersPayloadSchema = z.object({
  subscribers: z.array(SeedSubscriberSchema).min(1),
});

function mapSeedStatusToDbStatus(status: z.infer<typeof SeedSubscriberStatusSchema>) {
  switch (status) {
    case "ACTIVE":
      return "active" as const;
    case "UNSUBSCRIBED":
      return "unsubscribed" as const;
    case "BOUNCED":
      return "bounced" as const;
    case "PAUSED":
      // App schema does not have "paused"; keep them pending so they won't be treated as active.
      return "pending_verification" as const;
    default:
      return undefined;
  }
}

export const adminSeedRoutes: ServerRoute[] = [
  {
    method: "POST",
    path: "/api/admin/seed/subscribers",
    handler: async (request) => {
      const parsed = SeedSubscribersPayloadSchema.safeParse(request.payload ?? {});
      if (!parsed.success) {
        throw Boom.badRequest(
          parsed.error.issues.map((issue) => issue.message).join("; "),
        );
      }

      const db = getDb();
      const results = [];

      for (const seed of parsed.data.subscribers) {
        const subscriber = await subscriberStore.create({
          email: seed.email,
          preferences: DEFAULT_SUBSCRIBER_PREFERENCES,
        });
        if (!subscriber) {
          throw Boom.internal("Subscriber could not be created.");
        }

        const now = new Date();
        const nextStatus = mapSeedStatusToDbStatus(seed.status);
        const emailVerified = seed.email_verified;

        // Store adoption-digest-style fields in metadata_json to keep the core schema stable.
        const metadataPatch: Record<string, unknown> = {};
        if (seed.timezone) metadataPatch.timezone = seed.timezone;
        if (typeof seed.preferred_send_hour === "number") {
          metadataPatch.preferredSendHour = seed.preferred_send_hour;
        }

        const subscriberRow = await db.query.subscribers.findFirst({
          where: eq(subscribers.id, subscriber.id),
        });

        if (!subscriberRow) {
          throw Boom.internal("Seeded subscriber could not be loaded for update.");
        }

        await db
          .update(subscribers)
          .set({
            ...(nextStatus ? { status: nextStatus } : null),
            ...(emailVerified === true ? { doubleOptInConfirmedAt: now } : null),
            ...(emailVerified === false ? { doubleOptInConfirmedAt: null } : null),
            metadataJson: {
              ...(subscriberRow.metadataJson ?? {}),
              ...metadataPatch,
            },
            updatedAt: now,
          })
          .where(eq(subscribers.id, subscriber.id));

        const refreshed = await subscriberStore.getById(subscriber.id);
        if (!refreshed) {
          throw Boom.internal("Seeded subscriber could not be reloaded.");
        }

        results.push(refreshed);
      }

      return {
        subscribers: results,
      };
    },
  },
];
