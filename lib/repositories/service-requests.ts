import { ObjectId } from "mongodb";

import {
  SERVICE_REQUESTS_COLLECTION,
  type ServiceRequestDocument,
  type ServiceRequestStatus,
} from "@/lib/models";

import { getDatabase } from "./database";

/**
 * Datos que aporta la capa de API al crear una solicitud.
 * `_id`, `createdAt` y `updatedAt` los administra esta capa de persistencia.
 */
export type NewServiceRequest = Omit<
  ServiceRequestDocument,
  "_id" | "createdAt" | "updatedAt"
>;

async function getServiceRequestsCollection() {
  const db = await getDatabase();
  return db.collection<ServiceRequestDocument>(SERVICE_REQUESTS_COLLECTION);
}

/** Buscar una solicitud por su `_id`. */
export async function findServiceRequestById(
  id: ObjectId
): Promise<ServiceRequestDocument | null> {
  const requests = await getServiceRequestsCollection();
  return requests.findOne({ _id: id });
}

/**
 * Listar las solicitudes de un usuario (`serviceRequests.userId → users._id`).
 * Las referencias a mascota, servicio y proveedor se mantienen por `ObjectId`.
 */
export async function findServiceRequestsByUserId(
  userId: ObjectId
): Promise<ServiceRequestDocument[]> {
  const requests = await getServiceRequestsCollection();
  return requests.find({ userId }).toArray();
}

/** Crear una solicitud de servicio. */
export async function createServiceRequest(
  data: NewServiceRequest
): Promise<ServiceRequestDocument> {
  const requests = await getServiceRequestsCollection();
  const now = new Date();
  const request: ServiceRequestDocument = {
    ...data,
    _id: new ObjectId(),
    createdAt: now,
    updatedAt: now,
  };

  await requests.insertOne(request);
  return request;
}

/**
 * Actualizar el estado de una solicitud.
 * Devuelve el documento resultante o `null` si el `_id` no existe.
 */
export async function updateServiceRequestStatus(
  id: ObjectId,
  status: ServiceRequestStatus
): Promise<ServiceRequestDocument | null> {
  const requests = await getServiceRequestsCollection();

  return requests.findOneAndUpdate(
    { _id: id },
    { $set: { status, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}
