import Boom from "@hapi/boom";
import type { ServerRoute } from "@hapi/hapi";
import {
  CreateSubscriberInputSchema,
  UpdateSubscriberPreferencesInputSchema,
  UpdateSubscriberSelectedAnimalsInputSchema,
} from "@paws/contracts";
import type { ZodTypeAny } from "zod";
import { ZodError } from "zod";
import { subscriberStore } from "../stores/subscriber.store.js";

export const subscribersRoutes: ServerRoute[] = [
  {
    method: "GET",
    path: "/api/subscribers",
    handler: () => subscriberStore.list(),
  },
  {
    method: "POST",
    path: "/api/subscribers",
    handler: async (request) => {
      const input = parsePayload(CreateSubscriberInputSchema, request.payload);
      const subscriber = await subscriberStore.create(input);
      return subscriber;
    },
  },
  {
    method: "PATCH",
    path: "/api/subscribers/{id}/preferences",
    handler: async (request) => {
      const input = parsePayload(UpdateSubscriberPreferencesInputSchema, request.payload);
      const subscriber = await subscriberStore.updatePreferences(request.params.id, input);

      if (!subscriber) {
        throw Boom.notFound(`Subscriber ${request.params.id} was not found.`);
      }

      return subscriber;
    },
  },
  {
    method: "PATCH",
    path: "/api/subscribers/{id}/selected-animals",
    handler: async (request) => {
      const input = parsePayload(UpdateSubscriberSelectedAnimalsInputSchema, request.payload);

      try {
        const subscriber = await subscriberStore.updateSelectedAnimals(request.params.id, input);

        if (!subscriber) {
          throw Boom.notFound(`Subscriber ${request.params.id} was not found.`);
        }

        return subscriber;
      } catch (error) {
        if (Boom.isBoom(error)) {
          throw error;
        }

        throw Boom.badRequest(error instanceof Error ? error.message : "Invalid selected animals.");
      }
    },
  },
  {
    method: "DELETE",
    path: "/api/subscribers/{id}",
    handler: async (request) => {
      const deleted = await subscriberStore.delete(request.params.id);

      if (!deleted) {
        throw Boom.notFound(`Subscriber ${request.params.id} was not found.`);
      }

      return {
        success: true,
      };
    },
  },
  {
    method: "POST",
    path: "/api/subscribers/{id}/send-notification",
    handler: async (request) => {
      const result = await subscriberStore.sendNotification(request.params.id);

      if (!result) {
        throw Boom.notFound(`Subscriber ${request.params.id} was not found.`);
      }

      return {
        success: true,
        message: "Notification queued for sending",
      };
    },
  },
];

function parsePayload<Schema extends ZodTypeAny>(schema: Schema, payload: unknown) {
  try {
    return schema.parse(payload ?? {});
  } catch (error) {
    if (error instanceof ZodError) {
      throw Boom.badRequest(error.issues.map((issue) => issue.message).join("; "));
    }

    throw error;
  }
}
