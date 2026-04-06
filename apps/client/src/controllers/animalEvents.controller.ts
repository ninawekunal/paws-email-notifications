import { AnimalEventSchema, type AnimalEvent } from "@paws/contracts";
import { fetchJson } from "./apiClient";

export async function getAnimalEvents(apiBaseUrl: string): Promise<AnimalEvent[]> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/animal-events`);
  return AnimalEventSchema.array().parse(data);
}
