import Boom from "@hapi/boom";
import type { ServerRoute } from "@hapi/hapi";
import { animalStore } from "../stores/animal.store.js";

export const animalsRoutes: ServerRoute[] = [
  {
    method: "GET",
    path: "/api/animals",
    handler: () => animalStore.list(),
  },
  {
    method: "GET",
    path: "/api/animals/{id}",
    handler: async (request) => {
      const animal = await animalStore.getById(request.params.id);

      if (!animal) {
        throw Boom.notFound(`Animal ${request.params.id} was not found.`);
      }

      return animal;
    },
  },
];
