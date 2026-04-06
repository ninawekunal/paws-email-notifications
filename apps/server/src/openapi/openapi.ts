import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import {
  AnimalEventSchema,
  AnimalSchema,
  AnimalSyncResultSchema,
  CreateSubscriberInputSchema,
  ScraperRuleSchema,
  SubscriberSchema,
  UpdateSubscriberPreferencesInputSchema,
  UpdateSubscriberSelectedAnimalsInputSchema,
} from "@paws/contracts";

const HealthResponseSchema = z.object({ ok: z.boolean() });
const DeleteResponseSchema = z.object({ success: z.boolean() });
const SendNotificationResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
});

const SeedSubscriberStatusSchema = z.enum(["ACTIVE", "PAUSED", "UNSUBSCRIBED", "BOUNCED"]).optional();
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
const SeedSubscribersResponseSchema = z.object({
  subscribers: z.array(SubscriberSchema),
});

const ErrorResponseSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
});

export function buildOpenApiSpec() {
  extendZodWithOpenApi(z);
  const registry = new OpenAPIRegistry();

  const Animal = registry.register("Animal", AnimalSchema);
  const AnimalEvent = registry.register("AnimalEvent", AnimalEventSchema);
  const ScraperRule = registry.register("ScraperRule", ScraperRuleSchema);
  const Subscriber = registry.register("Subscriber", SubscriberSchema);
  const AnimalSyncResult = registry.register("AnimalSyncResult", AnimalSyncResultSchema);

  const CreateSubscriberInput = registry.register(
    "CreateSubscriberInput",
    CreateSubscriberInputSchema,
  );
  const UpdateSubscriberPreferencesInput = registry.register(
    "UpdateSubscriberPreferencesInput",
    UpdateSubscriberPreferencesInputSchema,
  );
  const UpdateSubscriberSelectedAnimalsInput = registry.register(
    "UpdateSubscriberSelectedAnimalsInput",
    UpdateSubscriberSelectedAnimalsInputSchema,
  );

  const HealthResponse = registry.register("HealthResponse", HealthResponseSchema);
  const DeleteResponse = registry.register("DeleteResponse", DeleteResponseSchema);
  const SendNotificationResponse = registry.register(
    "SendNotificationResponse",
    SendNotificationResponseSchema,
  );

  const SeedSubscribersPayload = registry.register(
    "SeedSubscribersPayload",
    SeedSubscribersPayloadSchema,
  );
  const SeedSubscribersResponse = registry.register(
    "SeedSubscribersResponse",
    SeedSubscribersResponseSchema,
  );

  const ErrorResponse = registry.register("ErrorResponse", ErrorResponseSchema);

  registry.registerPath({
    method: "get",
    path: "/api/health",
    tags: ["Health"],
    responses: {
      200: {
        description: "Service health check.",
        content: {
          "application/json": {
            schema: HealthResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/animals",
    tags: ["Animals"],
    responses: {
      200: {
        description: "List adoptable animals.",
        content: {
          "application/json": {
            schema: z.array(Animal),
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/animals/{id}",
    tags: ["Animals"],
    request: {
      params: z.object({
        id: z.string(),
      }),
    },
    responses: {
      200: {
        description: "Fetch a single animal by id.",
        content: {
          "application/json": {
            schema: Animal,
          },
        },
      },
      404: {
        description: "Animal not found.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/animal-events",
    tags: ["Animal Events"],
    responses: {
      200: {
        description: "List detected animal status change events.",
        content: {
          "application/json": {
            schema: z.array(AnimalEvent),
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/subscribers",
    tags: ["Subscribers"],
    responses: {
      200: {
        description: "List subscribers and their preferences.",
        content: {
          "application/json": {
            schema: z.array(Subscriber),
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/subscribers",
    tags: ["Subscribers"],
    request: {
      body: {
        content: {
          "application/json": {
            schema: CreateSubscriberInput,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Create a new subscriber.",
        content: {
          "application/json": {
            schema: Subscriber,
          },
        },
      },
      400: {
        description: "Invalid payload.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/subscribers/{id}/preferences",
    tags: ["Subscribers"],
    request: {
      params: z.object({
        id: z.string(),
      }),
      body: {
        content: {
          "application/json": {
            schema: UpdateSubscriberPreferencesInput,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Update subscriber preferences.",
        content: {
          "application/json": {
            schema: Subscriber,
          },
        },
      },
      400: {
        description: "Invalid payload.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
      404: {
        description: "Subscriber not found.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/subscribers/{id}/selected-animals",
    tags: ["Subscribers"],
    request: {
      params: z.object({
        id: z.string(),
      }),
      body: {
        content: {
          "application/json": {
            schema: UpdateSubscriberSelectedAnimalsInput,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Update subscriber's selected animal whitelist.",
        content: {
          "application/json": {
            schema: Subscriber,
          },
        },
      },
      400: {
        description: "Invalid payload.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
      404: {
        description: "Subscriber not found.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "delete",
    path: "/api/subscribers/{id}",
    tags: ["Subscribers"],
    request: {
      params: z.object({
        id: z.string(),
      }),
    },
    responses: {
      200: {
        description: "Delete a subscriber.",
        content: {
          "application/json": {
            schema: DeleteResponse,
          },
        },
      },
      404: {
        description: "Subscriber not found.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/subscribers/{id}/send-notification",
    tags: ["Subscribers"],
    request: {
      params: z.object({
        id: z.string(),
      }),
    },
    responses: {
      200: {
        description: "Queue an email notification send for the subscriber.",
        content: {
          "application/json": {
            schema: SendNotificationResponse,
          },
        },
      },
      404: {
        description: "Subscriber not found.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/scraper-rules",
    tags: ["Scraper Rules"],
    responses: {
      200: {
        description: "List configured scraper rules.",
        content: {
          "application/json": {
            schema: z.array(ScraperRule),
          },
        },
      },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/admin/scrapes/paws/cats/run",
    tags: ["Admin"],
    responses: {
      200: {
        description:
          "Scrape PAWS cat listings/details, update canonical animals, diff snapshots, and emit animal events.",
        content: {
          "application/json": {
            schema: AnimalSyncResult,
          },
        },
      }
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/admin/seed/subscribers",
    tags: ["Admin"],
    request: {
      body: {
        content: {
          "application/json": {
            schema: SeedSubscribersPayload,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Seed subscribers in bulk (admin-only helper).",
        content: {
          "application/json": {
            schema: SeedSubscribersResponse,
          },
        },
      },
      400: {
        description: "Invalid payload.",
        content: {
          "application/json": {
            schema: ErrorResponse,
          },
        },
      },
    },
  });

  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.3",
    info: {
      title: "PAWS Email Notifications API",
      version: "0.1.0",
      description:
        "Admin-facing API for scraping PAWS adoptable animals, managing subscribers, and staging notification deliveries.",
    },
  });
}
