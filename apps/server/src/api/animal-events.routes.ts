import type { ServerRoute } from "@hapi/hapi";
import { animalEventStore } from "../stores/animal-event.store.js";

export const animalEventsRoutes: ServerRoute[] = [
  {
    method: "GET",
    path: "/api/animal-events",
    handler: () => animalEventStore.list(),
  },
];
