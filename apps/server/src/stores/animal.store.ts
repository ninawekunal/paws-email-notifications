import type { Animal } from "@paws/contracts";
import { animalsDatasource } from "../datasources/animals.datasource.js";

export const animalStore = {
  list: () => animalsDatasource.list(),
  getById: (id: string) => animalsDatasource.getByExternalId(id),
  upsertMany: (animals: Animal[]) => animalsDatasource.replaceAll(animals),
};
