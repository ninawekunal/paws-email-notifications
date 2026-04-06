import type {
  CreateSubscriberInput,
  Subscriber,
  UpdateSubscriberPreferencesInput,
  UpdateSubscriberSelectedAnimalsInput,
} from "@paws/contracts";
import { subscribersDatasource } from "../datasources/subscribers.datasource.js";

export const subscriberStore = {
  list: () => subscribersDatasource.list(),
  getById: (id: string) => subscribersDatasource.getById(id),
  create: (input: CreateSubscriberInput) => subscribersDatasource.create(input),
  updatePreferences: (id: string, input: UpdateSubscriberPreferencesInput) =>
    subscribersDatasource.updatePreferences(id, input),
  updateSelectedAnimals: (id: string, input: UpdateSubscriberSelectedAnimalsInput) =>
    subscribersDatasource.updateSelectedAnimals(id, input),
  async delete(id: string) {
    return await subscribersDatasource.delete(id);
  },
  async sendNotification(id: string) {
    return await subscribersDatasource.sendNotification(id);
  },
  upsertMany: (subscribers: Subscriber[]) => subscribersDatasource.replaceAll(subscribers),
};
