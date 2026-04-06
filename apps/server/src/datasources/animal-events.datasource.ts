import { AnimalEventSchema, type AnimalEvent } from "@paws/contracts";
import { desc } from "drizzle-orm";
import { getDb } from "../db/runtime.js";
import { animalEvents } from "../db/schema/index.js";
import { mapContractEventTypeToDb, parseAnimalEventRecord } from "./db-mappers.js";
import { animalsDatasource } from "./animals.datasource.js";

export const animalEventsDatasource = {
  async list() {
    const db = getDb();
    const rows = await db
      .select()
      .from(animalEvents)
      .orderBy(desc(animalEvents.createdAt));

    return rows.flatMap((row) => {
      const parsedEvent = parseAnimalEventRecord(row.payloadJson);

      if (parsedEvent) {
        return [parsedEvent];
      }

      return [];
    });
  },

  async appendMany(nextEvents: AnimalEvent[]) {
    if (nextEvents.length === 0) {
      return;
    }

    const db = getDb();
    const animalLookup = await animalsDatasource.findInternalIdsByExternalIds(
      [...new Set(nextEvents.map((event) => event.animalId))],
    );

    const values = nextEvents.flatMap((event) => {
      const mappedAnimal = animalLookup.get(event.animalId);

      if (!mappedAnimal) {
        return [];
      }

      return {
        animalId: mappedAnimal.id,
        eventType: mapContractEventTypeToDb(event.eventType),
        processingStatus: "pending" as const,
        dedupeKey: event.id,
        payloadJson: AnimalEventSchema.parse(event),
        createdAt: new Date(event.occurredAt),
        processedAt: null,
      };
    });

    if (values.length === 0) {
      return;
    }

    await db
      .insert(animalEvents)
      .values(values)
      .onConflictDoNothing({
        target: animalEvents.dedupeKey,
      });
  },
};
