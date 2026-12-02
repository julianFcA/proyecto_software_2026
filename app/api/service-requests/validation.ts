import { ObjectId } from "mongodb";

import type { NewServiceRequest } from "@/lib/repositories/service-requests";

/**
 * Validación manual del cuerpo de `POST /api/service-requests`.
 * Sigue el mismo enfoque que `app/api/pets/validation.ts`: sin dependencias de
 * esquemas, devolviendo un resultado discriminado con el dato listo para el
 * repository o el mensaje para el cliente.
 */
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Campos que acepta `POST /api/service-requests`. `userId` no está: lo
 * determina la sesión, nunca el cliente.
 */
const CREATE_FIELDS = [
  "petId",
  "serviceId",
  "providerId",
  "scheduledAt",
  "notes",
] as const;

/**
 * Campos que administra el servidor: nunca se aceptan desde el cliente.
 * `userId` lo aporta la sesión; `status` lo fija el Route Handler en `pending`;
 * `_id`, `createdAt` y `updatedAt` los administra la capa de persistencia.
 */
const MANAGED_FIELDS = [
  "_id",
  "userId",
  "status",
  "createdAt",
  "updatedAt",
] as const;

const MANAGED_FIELDS_LABEL = MANAGED_FIELDS.map(
  (field) => `"${field}"`
).join(", ");

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Convertir un identificador del body a `ObjectId`.
 * Devuelve `null` cuando el texto no es un ObjectId de 24 dígitos hexadecimales,
 * para no enviar una consulta inválida al repository.
 */
export function parseObjectId(value: string): ObjectId | null {
  if (!OBJECT_ID_PATTERN.test(value)) return null;
  return new ObjectId(value);
}

/** Leer el cuerpo JSON de la petición sin asumir su forma. */
export async function readJsonBody(
  request: Request
): Promise<ValidationResult<Record<string, unknown>>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail("El cuerpo de la solicitud debe ser un JSON válido.");
  }

  if (!isRecord(body)) {
    return fail("El cuerpo de la solicitud debe ser un objeto JSON.");
  }

  return { ok: true, data: body };
}

function readObjectId(
  value: unknown,
  field: string
): ValidationResult<ObjectId> {
  if (typeof value !== "string") {
    return fail(`El campo "${field}" es obligatorio y debe ser un texto.`);
  }

  const id = parseObjectId(value);

  if (!id) {
    return fail(
      `El campo "${field}" debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).`
    );
  }

  return { ok: true, data: id };
}

function readScheduledAt(value: unknown): ValidationResult<Date> {
  if (typeof value !== "string") {
    return fail(
      'El campo "scheduledAt" debe ser una fecha en formato ISO 8601 (texto).'
    );
  }

  const scheduledAt = new Date(value);

  if (Number.isNaN(scheduledAt.getTime())) {
    return fail('El campo "scheduledAt" no es una fecha válida.');
  }

  return { ok: true, data: scheduledAt };
}

function readNotes(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return fail('El campo "notes" debe ser un texto.');
  }

  const notes = value.trim();

  if (notes === "") {
    return fail('El campo "notes" no puede estar vacío.');
  }

  return { ok: true, data: notes };
}

/** Rechazar campos administrados por el servidor y campos desconocidos. */
function checkFields(body: Record<string, unknown>): string | null {
  const managed = MANAGED_FIELDS.find((field) => field in body);

  if (managed) {
    return `El campo "${managed}" no puede enviarse: ${MANAGED_FIELDS_LABEL} los administra el servidor.`;
  }

  const unknown = Object.keys(body).find(
    (field) => !(CREATE_FIELDS as readonly string[]).includes(field)
  );

  if (unknown) {
    return `El campo "${unknown}" no está permitido.`;
  }

  return null;
}

/**
 * Validar el cuerpo de `POST /api/service-requests` y devolver las referencias
 * como `ObjectId`, la fecha programada como `Date` y las notas como texto.
 *
 * `userId` y `status` no forman parte del resultado: los añade el Route Handler
 * (sesión y `"pending"` respectivamente).
 */
export function parseNewServiceRequest(
  body: Record<string, unknown>
): ValidationResult<Omit<NewServiceRequest, "status">> {
  const fieldsError = checkFields(body);
  if (fieldsError) return fail(fieldsError);

  const petId = readObjectId(body.petId, "petId");
  if (!petId.ok) return petId;

  const serviceId = readObjectId(body.serviceId, "serviceId");
  if (!serviceId.ok) return serviceId;

  const providerId = readObjectId(body.providerId, "providerId");
  if (!providerId.ok) return providerId;

  const data: Omit<NewServiceRequest, "status"> = {
    petId: petId.data,
    serviceId: serviceId.data,
    providerId: providerId.data,
  };

  if (body.scheduledAt !== undefined) {
    const scheduledAt = readScheduledAt(body.scheduledAt);
    if (!scheduledAt.ok) return scheduledAt;
    data.scheduledAt = scheduledAt.data;
  }

  if (body.notes !== undefined) {
    const notes = readNotes(body.notes);
    if (!notes.ok) return notes;
    data.notes = notes.data;
  }

  return { ok: true, data };
}
