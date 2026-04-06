import { AnimalSyncResultSchema, type AnimalSyncResult } from "@paws/contracts";
import { fetchJson } from "./apiClient";

export async function syncAnimals(apiBaseUrl: string): Promise<AnimalSyncResult> {
  const data = await fetchJson<unknown>(`${apiBaseUrl}/admin/scrapes/paws/cats/run`, {
    method: "POST",
  });

  return AnimalSyncResultSchema.parse(data);
}
