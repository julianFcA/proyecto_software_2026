import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth/current-user";
import { findServiceRequestByIdForUser } from "@/lib/repositories/service-requests";

import { toServiceRequestResponse } from "../serialization";
import { parseObjectId } from "../validation";

type ServiceRequestRouteContext = { params: Promise<{ id: string }> };

async function readServiceRequestId(context: ServiceRequestRouteContext) {
  const { id } = await context.params;

  return parseObjectId(id);
}

function invalidIdResponse() {
  return NextResponse.json(
    {
      error:
        "El identificador debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).",
    },
    { status: 400 }
  );
}

/**
 * Misma respuesta para una solicitud inexistente o de otro usuario: no se
 * revela si el `_id` pertenece a otra cuenta.
 */
function notFoundResponse() {
  return NextResponse.json(
    { error: "La solicitud no existe." },
    { status: 404 }
  );
}

function serverErrorResponse(operation: string, error: unknown) {
  console.error(operation, error);

  return NextResponse.json(
    { error: "Error inesperado al procesar la solicitud." },
    { status: 500 }
  );
}

/**
 * `GET /api/service-requests/[id]`
 *
 * Devuelve una solicitud del usuario autenticado. El propietario sale de la
 * sesión HTTP-only y la búsqueda se delega en
 * `findServiceRequestByIdForUser`, cuyo filtro incluye `userId`; el Route
 * Handler no accede a MongoDB ni permite consultar solicitudes ajenas.
 */
export async function GET(
  _request: Request,
  context: ServiceRequestRouteContext
) {
  const auth = await requireUser();

  if (auth.response) return auth.response;

  const userId = parseObjectId(auth.user.id);

  if (!userId) {
    console.error(
      "Sesión con un id de usuario que no es un ObjectId válido."
    );

    return NextResponse.json(
      { error: "Error inesperado al procesar la solicitud." },
      { status: 500 }
    );
  }

  const serviceRequestId = await readServiceRequestId(context);

  if (!serviceRequestId) return invalidIdResponse();

  try {
    const serviceRequest = await findServiceRequestByIdForUser(
      userId,
      serviceRequestId
    );

    if (!serviceRequest) return notFoundResponse();

    return NextResponse.json(toServiceRequestResponse(serviceRequest));
  } catch (error) {
    return serverErrorResponse("GET /api/service-requests/[id]", error);
  }
}
