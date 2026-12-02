import { NextResponse } from "next/server";

import { deletePet, findPetById, updatePet } from "@/lib/repositories/pets";

import { parseObjectId, parsePetUpdate, readJsonBody } from "../validation";

type PetRouteContext = { params: Promise<{ id: string }> };

async function readPetId(context: PetRouteContext) {
  const { id } = await context.params;

  return parseObjectId(id);
}

function invalidIdResponse() {
  return NextResponse.json(
    { error: 'El identificador debe ser un ObjectId de MongoDB válido (24 caracteres hexadecimales).' },
    { status: 400 }
  );
}

function notFoundResponse() {
  return NextResponse.json({ error: "La mascota no existe." }, { status: 404 });
}

function serverErrorResponse(operation: string, error: unknown) {
  console.error(operation, error);

  return NextResponse.json(
    { error: "Error inesperado al procesar la solicitud." },
    { status: 500 }
  );
}

export async function GET(_request: Request, context: PetRouteContext) {
  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  try {
    const pet = await findPetById(petId);

    if (!pet) return notFoundResponse();

    return NextResponse.json(pet);
  } catch (error) {
    return serverErrorResponse("GET /api/pets/[id]", error);
  }
}

export async function PATCH(request: Request, context: PetRouteContext) {
  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parsePetUpdate(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const pet = await updatePet(petId, parsed.data);

    if (!pet) return notFoundResponse();

    return NextResponse.json(pet);
  } catch (error) {
    return serverErrorResponse("PATCH /api/pets/[id]", error);
  }
}

export async function DELETE(_request: Request, context: PetRouteContext) {
  const petId = await readPetId(context);

  if (!petId) return invalidIdResponse();

  try {
    const deleted = await deletePet(petId);

    if (!deleted) return notFoundResponse();

    return NextResponse.json({ message: "Mascota eliminada." });
  } catch (error) {
    return serverErrorResponse("DELETE /api/pets/[id]", error);
  }
}
