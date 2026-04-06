import { AnimalSnapshotSchema, type AnimalSnapshot } from "@paws/contracts";
import { asc } from "drizzle-orm";
import { getDb } from "../db/runtime.js";
import { animalSnapshots } from "../db/schema/index.js";
import { animalsDatasource } from "./animals.datasource.js";

export const animalSnapshotsDatasource = {
  async list() {
    const db = getDb();
    const rows = await db
      .select({
        snapshotJson: animalSnapshots.snapshotJson,
      })
      .from(animalSnapshots)
      .orderBy(asc(animalSnapshots.scrapedAt));

    return rows
      .map((row) => AnimalSnapshotSchema.safeParse(row.snapshotJson))
      .filter((result) => result.success)
      .map((result) => result.data);
  },

  async appendMany(nextSnapshots: AnimalSnapshot[]) {
    if (nextSnapshots.length === 0) {
      return;
    }

    const db = getDb();
    const animalLookup = await animalsDatasource.findInternalIdsByExternalIds(
      [...new Set(nextSnapshots.map((snapshot) => snapshot.animalId))],
    );

    const values = nextSnapshots.flatMap((snapshot) => {
      const mappedAnimal = animalLookup.get(snapshot.animalId);

      if (!mappedAnimal) {
        return [];
      }

      return {
        animalId: mappedAnimal.id,
        status: snapshot.animal.status,
        sourceUrl: snapshot.animal.sourceUrl ?? mappedAnimal.detailUrl,
        primaryImageUrl: snapshot.animal.imageUrl ?? null,
        snapshotHash: snapshot.fingerprint,
        snapshotJson: snapshot,
        scrapedAt: new Date(snapshot.capturedAt),
        createdAt: new Date(snapshot.capturedAt),
      };
    });

    if (values.length === 0) {
      return;
    }

    await db
      .insert(animalSnapshots)
      .values(values)
      .onConflictDoNothing({
        target: [animalSnapshots.animalId, animalSnapshots.snapshotHash],
      });
  },
};
