import type { ObjectId } from "mongodb";

import { PROVIDERS_COLLECTION, type ProviderDocument } from "@/lib/models";

import { getDatabase } from "./database";

async function getProvidersCollection() {
  const db = await getDatabase();
  return db.collection<ProviderDocument>(PROVIDERS_COLLECTION);
}

/** Buscar un proveedor por su `_id`. */
export async function findProviderById(
  id: ObjectId
): Promise<ProviderDocument | null> {
  const providers = await getProvidersCollection();
  return providers.findOne({ _id: id });
}

/**
 * Listar los proveedores disponibles.
 * Los proveedores son datos de seed: no se administran desde la aplicación.
 */
export async function findActiveProviders(): Promise<ProviderDocument[]> {
  const providers = await getProvidersCollection();
  return providers.find({ active: true }).toArray();
}
