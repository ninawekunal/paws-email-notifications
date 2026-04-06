import type { Animal } from "@paws/contracts";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../db/runtime.js";
import { animalSnapshots, animals } from "../db/schema/index.js";
import {
  mapAnimalRowToContractAnimal,
  normalizeAnimalForPersistence,
  parseAnimalSnapshotRecord,
} from "./db-mappers.js";

export const animalsDatasource = {
  async list() {
    const db = getDb();
    const animalRows = await db.select().from(animals).orderBy(asc(animals.name));

    if (animalRows.length === 0) {
      return [];
    }

    const snapshotRows = await db
      .selectDistinctOn([animalSnapshots.animalId], {
        animalId: animalSnapshots.animalId,
        snapshotJson: animalSnapshots.snapshotJson,
      })
      .from(animalSnapshots)
      .where(
        inArray(
          animalSnapshots.animalId,
          animalRows.map((row) => row.id),
        ),
      )
      .orderBy(animalSnapshots.animalId, desc(animalSnapshots.scrapedAt));

    const latestSnapshotsByAnimalId = new Map(
      snapshotRows.map((row) => [row.animalId, parseAnimalSnapshotRecord(row.snapshotJson)]),
    );

    return animalRows.map((row) =>
      mapAnimalRowToContractAnimal(row, latestSnapshotsByAnimalId.get(row.id)),
    );
  },

  async getByExternalId(externalId: string) {
    const db = getDb();
    const row = await db.query.animals.findFirst({
      where: eq(animals.externalId, externalId),
    });

    if (!row) {
      return undefined;
    }

    const latestSnapshotRow = await db.query.animalSnapshots.findFirst({
      columns: {
        snapshotJson: true,
      },
      where: eq(animalSnapshots.animalId, row.id),
      orderBy: (snapshot, { desc: orderByDesc }) => [orderByDesc(snapshot.scrapedAt)],
    });

    return mapAnimalRowToContractAnimal(
      row,
      latestSnapshotRow ? parseAnimalSnapshotRecord(latestSnapshotRow.snapshotJson) : undefined,
    );
  },

  async replaceAll(nextAnimals: Animal[]) {
    if (nextAnimals.length === 0) {
      return;
    }

    const db = getDb();

    await db.transaction(async (tx) => {
      for (const animal of nextAnimals) {
        const values = normalizeAnimalForPersistence(animal);

        await tx
          .insert(animals)
          .values(values)
          .onConflictDoUpdate({
            target: animals.externalId,
            set: {
              species: values.species,
              name: values.name,
              status: values.status,
              breed: values.breed,
              ageLabel: values.ageLabel,
              sex: values.sex,
              spayedNeutered: values.spayedNeutered,
              locationName: values.locationName,
              detailUrl: values.detailUrl,
              primaryImageUrl: values.primaryImageUrl,
              description: values.description,
              firstSeenAt: values.firstSeenAt,
              lastSeenAt: values.lastSeenAt,
              updatedAt: values.updatedAt,
            },
          });
      }
    });
  },

  async findInternalIdsByExternalIds(externalIds: string[]) {
    if (externalIds.length === 0) {
      return new Map<string, { detailUrl: string; id: string }>();
    }

    const db = getDb();
    const rows = await db
      .select({
        id: animals.id,
        externalId: animals.externalId,
        detailUrl: animals.detailUrl,
      })
      .from(animals)
      .where(inArray(animals.externalId, externalIds));

    return new Map(rows.map((row) => [row.externalId, { id: row.id, detailUrl: row.detailUrl }]));
  },
};
