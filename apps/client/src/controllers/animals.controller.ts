import { AnimalSchema, type Animal } from "@paws/contracts";
import { fetchJson, useApiBaseUrl } from "./apiClient";

export async function getAnimals(apiBaseUrl: string): Promise<Animal[]> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/animals`);
  return AnimalSchema.array().parse(data);
}

export async function getAnimal(apiBaseUrl: string, animalId: string): Promise<Animal> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/animals/${animalId}`);
  return AnimalSchema.parse(data);
}

export function useAnimalsEndpoint() {
  return `${useApiBaseUrl()}/animals`;
}
