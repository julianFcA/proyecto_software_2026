import type { ObjectId } from "mongodb";

import {
  PROVIDER_SERVICES_COLLECTION,
  type ProviderServiceDocument,
} from "@/lib/models";

import { getDatabase } from "./database";

/** Conflicto detectado antes de crear el índice único. */
export type ProviderServiceDuplicate = {
  providerId: ObjectId;
  serviceId: ObjectId;
  count: number;
};

/**
 * Inicializa los índices documentados de `providerServices`
 * (`docs/database.md` §12):
 *
 * - `{ providerId: 1, serviceId: 1 }` con `unique: true`: impide más de una
 *   relación (activa o inactiva) para el mismo proveedor y servicio.
 * - `{ serviceId: 1 }`: consultas que parten de un servicio para encontrar sus
 *   proveedores. Las consultas por proveedor usan el prefijo del índice
 *   compuesto.
 *
 * Antes de crear el índice único comprueba que no existan duplicados por
 * `providerId + serviceId`. Si los hay NO se eliminan ni se corrige nada: lanza
 * un error con el conflicto exacto para resolverlo manualmente.
 *
 * Es idempotente: `createIndex` con la misma clave y opciones no hace nada si
 * el índice ya existe. Reutiliza `getDatabase()` (una sola conexión); el seed de
 * datos no crea índices.
 */
export async function ensureProviderServiceIndexes(): Promise<void> {
  const db = await getDatabase();
  const providerServices =
    db.collection<ProviderServiceDocument>(PROVIDER_SERVICES_COLLECTION);

  const duplicates = await providerServices
    .aggregate<{
      _id: { providerId: ObjectId; serviceId: ObjectId };
      count: number;
    }>([
      {
        $group: {
          _id: { providerId: "$providerId", serviceId: "$serviceId" },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ])
    .toArray();

  if (duplicates.length > 0) {
    const conflicts = duplicates
      .map(
        ({ _id, count }) =>
          `providerId=${_id.providerId.toHexString()} serviceId=${_id.serviceId.toHexString()} (${count} documentos)`
      )
      .join("\n");

    throw new Error(
      `No se creó el índice único de \`${PROVIDER_SERVICES_COLLECTION}\`: existen ${duplicates.length} duplicado(s) por providerId + serviceId. No se modificó ningún documento; resuélvelos antes de reintentar:\n${conflicts}`
    );
  }

  await providerServices.createIndex(
    { providerId: 1, serviceId: 1 },
    { unique: true }
  );
  await providerServices.createIndex({ serviceId: 1 });
}
