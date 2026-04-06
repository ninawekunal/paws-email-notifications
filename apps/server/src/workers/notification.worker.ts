import { getDb } from "../db/runtime.js";
import { animalEvents, animals, notificationDeliveries, subscribers } from "../db/schema/index.js";
import { eq } from "drizzle-orm";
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

      // Get animal details for notifications
      const events = await db.query.animalEvents.findMany({
        where: (tbl) => eq(tbl.id, deliveries[0].animalEventId), // Just get the table type
      });

      if (events.length === 0) {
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

      // Get all animals for the events
      const animalIds = [...new Set(deliveries.map((d) => d.animalEventId))];
      const animalRecords = await db
        .select()
        .from(animals)
        .innerJoin(animalEvents, eq(animals.id, animalEvents.animalId))
        .where((tbl) => eq(animalEvents.id, events[0].id));

      // Send email
      const animalDetails = animalRecords.map((r) => r.animals);
      const emailHtml = buildNotificationEmail(subscriber.email, animalDetails);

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

function buildNotificationEmail(email: string, animals: any[]): string {
  const animalList = animals
    .map(
      (a) => `
    <div style="margin: 15px 0; padding: 10px; border-left: 3px solid #007bff;">
      <h3 style="margin: 0 0 5px 0;">${a.name}</h3>
      <p style="margin: 5px 0; color: #666;">
        <strong>${a.species}</strong> • ${a.breed || "Mixed breed"} • ${a.ageLabel || "Age unknown"}
      </p>
      <p style="margin: 5px 0; color: #666;">${a.description || "No description available"}</p>
      <a href="${a.detailUrl}" style="color: #007bff; text-decoration: none;">View on PAWS →</a>
    </div>
  `,
    )
    .join("");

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
            <p>We have new animals available that match your adoption preferences:</p>
            
            ${animalList}
            
            <p style="margin-top: 20px;">
              <a href="${process.env.APP_BASE_URL || "https://paws-adoption.example.com"}" 
                 style="display: inline-block; background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                View All Animals
              </a>
            </p>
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
