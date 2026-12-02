/**
 * Inicializa los índices documentados de MongoDB (`docs/database.md` §12).
 *
 * Infraestructura, no seed: `scripts/seed.ts` solo carga datos. Se ejecuta con
 * `npm run db:indexes` (`scripts/indexes.mjs` arranca este archivo con el alias
 * `@/`) y reutiliza `getDatabase()`, la única conexión de `lib/mongodb.ts`.
 *
 * Aborta sin modificar nada si hay duplicados por `providerId + serviceId`.
 */
import clientPromise from "@/lib/mongodb";
import { ensureProviderServiceIndexes } from "@/lib/repositories/indexes";

async function main(): Promise<void> {
  await ensureProviderServiceIndexes();
  console.log("Índices de providerServices listos:");
  console.log("  { providerId: 1, serviceId: 1 } unique");
  console.log("  { serviceId: 1 }");
}

main()
  .then(async () => {
    const client = await clientPromise;
    await client.close();
  })
  .catch(async (error: unknown) => {
    console.error("No se pudieron crear los índices:", error);
    process.exitCode = 1;
    const client = await clientPromise;
    await client.close();
  });
