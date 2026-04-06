import { animalEventsDatasource } from "../datasources/animal-events.datasource.js";

export const animalEventStore = {
  list: () => animalEventsDatasource.list(),
};
