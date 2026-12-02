import type { ObjectId } from "mongodb";

import { SERVICES_COLLECTION, type ServiceDocument } from "@/lib/models";

import { getDatabase } from "./database";

async function getServicesCollection() {
  const db = await getDatabase();
  return db.collection<ServiceDocument>(SERVICES_COLLECTION);
}

/** Buscar un servicio por su `_id`. */
export async function findServiceById(id: ObjectId): Promise<ServiceDocument | null> {
  const services = await getServicesCollection();
  return services.findOne({ _id: id });
}

/**
 * Listar los servicios disponibles.
 * Los servicios son datos de seed: no se administran desde la aplicación.
 */
export async function findActiveServices(): Promise<ServiceDocument[]> {
  const services = await getServicesCollection();
  return services.find({ active: true }).toArray();
}
