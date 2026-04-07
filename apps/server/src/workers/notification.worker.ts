import { getDb } from "../db/runtime.js";
import { animalEvents, animals, notificationDeliveries, subscribers } from "../db/schema/index.js";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import type { AppConfig, AppLogger } from "../shared/types/index.js";

type NotificationLog = {
  id: string;
  subscriberId: string;
  animalEventId: string;
  status: "queued" | "sending" | "sent" | "failed" | "skipped";
  error?: string;
};

export const notificationWorker = {
  name: "send-animal-notifications",
  description: "Sends adoption notifications to subscribers via Brevo email service.",

  async run(appConfig: AppConfig, logger: AppLogger): Promise<NotificationLog[]> {
    const config = appConfig;
    const db = getDb();
    const results: NotificationLog[] = [];

    // Skip if email not configured
    if (!config.brevoApiKey || !config.emailFrom) {
      logger.warn("notificationWorker.skip", "Brevo email not configured. Skipping worker.", {
        hasBrevoApiKey: Boolean(config.brevoApiKey),
        hasEmailFrom: Boolean(config.emailFrom),
      });
      return results;
    }

    // Fetch all queued notifications
    const queuedDeliveries = await db.query.notificationDeliveries.findMany({
      where: eq(notificationDeliveries.status, "queued"),
      limit: 100, // Process in batches
    });

    if (queuedDeliveries.length === 0) {
      return results;
    }

    // Group by subscriber to batch emails
    const deliveriesBySubscriber = new Map<string, typeof queuedDeliveries>();

    for (const delivery of queuedDeliveries) {
      const key = delivery.subscriberId;
      if (!deliveriesBySubscriber.has(key)) {
        deliveriesBySubscriber.set(key, []);
      }
      deliveriesBySubscriber.get(key)!.push(delivery);
    }

    // Send emails for each subscriber
    for (const [subscriberId, deliveries] of deliveriesBySubscriber.entries()) {
      const subscriber = await db.query.subscribers.findFirst({
        where: eq(subscribers.id, subscriberId),
      });

      if (!subscriber) {
        logger.warn("notificationWorker.subscriberMissing", "Subscriber not found.", {
          subscriberId,
        });
        for (const delivery of deliveries) {
          results.push({
            id: delivery.id,
            subscriberId: delivery.subscriberId,
            animalEventId: delivery.animalEventId,
            status: "failed",
            error: "Subscriber not found",
          });
        }
        continue;
      }

      const deliveryEventIds = [...new Set(deliveries.map((delivery) => delivery.animalEventId))];

      const eventRows = await db
        .select({
          id: animalEvents.id,
          animalId: animalEvents.animalId,
        })
        .from(animalEvents)
        .where(inArray(animalEvents.id, deliveryEventIds));

      if (eventRows.length === 0) {
        logger.warn("notificationWorker.eventMissing", "Animal event not found for delivery batch.", {
          subscriberId,
          deliveryCount: deliveries.length,
        });
        for (const delivery of deliveries) {
          results.push({
            id: delivery.id,
            subscriberId: delivery.subscriberId,
            animalEventId: delivery.animalEventId,
            status: "failed",
            error: "Event not found",
          });
        }
        continue;
      }

      const animalIdsFromEvents = [...new Set(eventRows.map((eventRow) => eventRow.animalId))];

      const matchingAnimals = await db
        .select({
          id: animals.id,
          name: animals.name,
          breed: animals.breed,
          ageLabel: animals.ageLabel,
          detailUrl: animals.detailUrl,
          primaryImageUrl: animals.primaryImageUrl,
        })
        .from(animals)
        .where(inArray(animals.id, animalIdsFromEvents));

      const emailAnimals: EmailAnimal[] = matchingAnimals.map((animal) => ({
        id: animal.id,
        name: animal.name,
        ageLabel: animal.ageLabel ?? undefined,
        breed: animal.breed ?? undefined,
        detailUrl: animal.detailUrl,
        imageUrl: animal.primaryImageUrl ?? undefined,
      }));

      const needed = Math.max(0, 5 - emailAnimals.length);

      if (needed > 0) {
        const supplemental = await db
          .select({
            id: animals.id,
            name: animals.name,
            breed: animals.breed,
            ageLabel: animals.ageLabel,
            detailUrl: animals.detailUrl,
            primaryImageUrl: animals.primaryImageUrl,
          })
          .from(animals)
          .where(
            and(
              eq(animals.species, "cat"),
              eq(animals.status, "open"),
              emailAnimals.length > 0 ? notInArray(animals.id, emailAnimals.map((animal) => animal.id)) : undefined,
            ),
          )
          .limit(needed);

        for (const animal of supplemental) {
          emailAnimals.push({
            id: animal.id,
            name: animal.name,
            ageLabel: animal.ageLabel ?? undefined,
            breed: animal.breed ?? undefined,
            detailUrl: animal.detailUrl,
            imageUrl: animal.primaryImageUrl ?? undefined,
          });
        }
      }

      const emailHtml = buildNotificationEmail(subscriber.email, emailAnimals);

      try {
        await sendBrevoEmail({
          apiKey: config.brevoApiKey,
          toEmail: subscriber.email,
          toName: subscriber.email,
          fromEmail: config.emailFrom,
          fromName: config.emailFromName || "PAWS Adoption Alerts",
          subject: `New adoption opportunities for ${subscriber.email}`,
          htmlContent: emailHtml,
        });

        // Mark deliveries as sent
        await db.transaction(async (tx) => {
          for (const delivery of deliveries) {
            await tx
              .update(notificationDeliveries)
              .set({ status: "sent", updatedAt: new Date() })
              .where(eq(notificationDeliveries.id, delivery.id));

            results.push({
              id: delivery.id,
              subscriberId: delivery.subscriberId,
              animalEventId: delivery.animalEventId,
              status: "sent",
            });
          }
        });

        logger.info("notificationWorker.sent", "Notification email sent.", {
          subscriberId,
          email: subscriber.email,
          deliveryCount: deliveries.length,
        });
      } catch (error) {
        logger.error("notificationWorker.sendFailed", "Failed to send notification email.", {
          subscriberId,
          email: subscriber.email,
          error: error instanceof Error ? error.message : String(error),
        });

        // Mark deliveries as failed
        await db.transaction(async (tx) => {
          for (const delivery of deliveries) {
            await tx
              .update(notificationDeliveries)
              .set({
                status: "failed",
                failureReason: error instanceof Error ? error.message : String(error),
                updatedAt: new Date(),
              })
              .where(eq(notificationDeliveries.id, delivery.id));

            results.push({
              id: delivery.id,
              subscriberId: delivery.subscriberId,
              animalEventId: delivery.animalEventId,
              status: "failed",
              error: error instanceof Error ? error.message : String(error),
            });
          }
        });
      }
    }

    return results;
  },
};

type EmailAnimal = {
  id: string;
  name: string;
  ageLabel?: string;
  breed?: string;
  detailUrl: string;
  imageUrl?: string;
};

async function sendBrevoEmail({
  apiKey,
  toEmail,
  toName,
  fromEmail,
  fromName,
  subject,
  htmlContent,
}: {
  apiKey: string;
  toEmail: string;
  toName: string;
  fromEmail: string;
  fromName: string;
  subject: string;
  htmlContent: string;
}): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: {
        name: fromName,
        email: fromEmail,
      },
      to: [
        {
          email: toEmail,
          name: toName,
        },
      ],
      subject,
      htmlContent,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Brevo API error: ${response.status} - ${error}`);
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function buildNotificationEmail(email: string, animals: EmailAnimal[]): string {
  const cards = animals.slice(0, Math.max(5, animals.length)).map((animal) => {
    const name = escapeHtml(animal.name);
    const breed = escapeHtml(animal.breed ?? "Mixed breed");
    const age = escapeHtml(animal.ageLabel ?? "Age unknown");
    const detailUrl = animal.detailUrl;
    const imageUrl = animal.imageUrl;

    const imageBlock = imageUrl
      ? `<img alt="${name}" src="${imageUrl}" style="display:block;width:100%;max-width:560px;height:auto;border-radius:12px;margin:0 0 12px 0;" />`
      : "";

    return `
      <div style="border:1px solid #e7e7e7;border-radius:14px;padding:16px;margin:0 0 16px 0;">
        ${imageBlock}
        <div style="font-size:20px;font-weight:700;line-height:1.2;margin:0 0 6px 0;">${name}</div>
        <div style="color:#555;font-size:14px;margin:0 0 10px 0;">${age} • ${breed}</div>
        <a href="${detailUrl}" style="display:inline-block;color:#0b6efd;text-decoration:none;font-weight:600;">View on PAWS →</a>
      </div>
    `.trim();
  });

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #007bff; color: white; padding: 20px; border-radius: 5px; }
          .content { padding: 20px 0; }
          .footer { color: #999; font-size: 12px; border-top: 1px solid #ddd; padding-top: 10px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">New Adoption Opportunities!</h1>
            <p style="margin: 10px 0 0 0;">We found animals matching your preferences at PAWS.</p>
          </div>
          
          <div class="content">
            <p>Hi there,</p>
            <p>Here are some cats you might like:</p>

            ${cards.join("\n")}

            <div style="text-align: center; margin: 26px 0 10px 0;">
              <a href="https://www.paws.org/adopt/cats/"
                 style="display: inline-block; background: #007bff; color: white; padding: 12px 22px; text-decoration: none; border-radius: 8px; font-weight: 700;">
                View All Cats on PAWS
              </a>
            </div>
          </div>
          
          <div class="footer">
            <p>You received this email because you're subscribed to PAWS adoption alerts.</p>
            <p>Email: ${email}</p>
          </div>
        </div>
      </body>
    </html>
  `;
}
