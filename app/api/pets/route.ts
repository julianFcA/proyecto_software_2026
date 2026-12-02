// `GET /api/pets` no está implementado: listar las mascotas de un usuario
// requiere conocer al propietario autenticado, y el proyecto todavía no tiene
// autenticación (no hay sesión ni identidad de usuario en el servidor). Sin esa
// dependencia, cualquier `ownerId` vendría del cliente y expondría mascotas de
// otras personas. No se añade un sustituto temporal.

import { NextResponse } from "next/server";

import { createPet } from "@/lib/repositories/pets";

import { parseNewPet, readJsonBody } from "./validation";

export async function POST(request: Request) {
  const body = await readJsonBody(request);

  if (!body.ok) {
    return NextResponse.json({ error: body.error }, { status: 400 });
  }

  const parsed = parseNewPet(body.data);

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const pet = await createPet(parsed.data);

    return NextResponse.json(pet, { status: 201 });
  } catch (error) {
    console.error("POST /api/pets", error);

    return NextResponse.json(
      { error: "Error inesperado al crear la mascota." },
      { status: 500 }
    );
  }
}
