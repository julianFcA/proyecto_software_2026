/**
 * Lógica de catálogo real de `/services` sobre el DTO de `GET /api/services`
 * (`ServiceCatalogItem` de `lib/service-requests-api.ts`).
 *
 * Sustituye a `lib/services.ts` (legacy) como lógica de la página: el catálogo
 * maestro vive en MongoDB y llega como DTO con `id` (ObjectId serializado),
 * `name`, `description`, `category`, `imageUrl?`, `durationMinutes?` y
 * `price?`. Los filtros del legacy que dependían de campos que el DTO no
 * expone (ubicación, distancia, rating, disponibilidad) se retiraron en la
 * migración y no se simulan aquí.
 */
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

/** Valor de la categoría que muestra todo el catálogo (tabs y sidebar). */
export const ALL_CATEGORIES = "all";

/** Resultados por página del grid de servicios. */
export const CATALOG_PAGE_SIZE = 6;

/** Estado de los filtros del catálogo (estado local de `/services`). */
export interface CatalogFilterState {
  /** `ALL_CATEGORIES` o la categoría seleccionada. */
  category: string;
  /** Valores tal como se escriben en los campos (vacío = sin límite). */
  priceMin: string;
  priceMax: string;
}

/** Estado inicial de los filtros (también lo restaura "Limpiar filtros"). */
export const INITIAL_CATALOG_FILTERS: CatalogFilterState = {
  category: ALL_CATEGORIES,
  priceMin: "",
  priceMax: "",
};

export type CatalogServiceSort =
  | "recommended"
  | "price-asc"
  | "price-desc";

/** Opciones del selector "Ordenar por" (solo criterios soportados por el DTO). */
export const CATALOG_SORT_OPTIONS = [
  { label: "Recomendados", value: "recommended" },
  { label: "Precio: menor a mayor", value: "price-asc" },
  { label: "Precio: mayor a menor", value: "price-desc" },
] as const;

/** Parámetros ya normalizados que consume `filterCatalogServices`. */
export interface CatalogFilterInput {
  query: string;
  category: string;
  priceMin: number | null;
  priceMax: number | null;
}

/** Conteo por categoría (faceta del sidebar). */
export interface CatalogCategoryCount {
  category: string;
  count: number;
}

/**
 * Orden de referencia de las categorías del catálogo maestro
 * (`scripts/seed.ts`). Una categoría fuera de esta lista se muestra después,
 * ordenada alfabéticamente: el DTO la define como texto libre
 * (`docs/database.md` §6).
 */
const CATEGORY_ORDER: readonly string[] = [
  "Veterinaria",
  "Peluquería",
  "Paseo",
  "Entrenamiento",
  "Cuidado Temporal",
];

/** Normaliza texto para búsquedas sin distinguir mayúsculas ni tildes. */
function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Categorías presentes en el catálogo, en el orden de referencia. */
export function catalogCategories(
  services: readonly ServiceCatalogItem[]
): string[] {
  const present = new Set(services.map((service) => service.category));
  const known = CATEGORY_ORDER.filter((category) => present.has(category));
  const rest = [...present]
    .filter((category) => !CATEGORY_ORDER.includes(category))
    .sort((a, b) => a.localeCompare(b, "es"));

  return [...known, ...rest];
}

/**
 * Aplica búsqueda por nombre + categoría + rango de precio (todas las
 * condiciones se cumplen a la vez). Un servicio sin `price` queda fuera cuando
 * hay un límite de precio activo: no se puede comparar lo que el catálogo no
 * declara.
 */
export function filterCatalogServices(
  list: readonly ServiceCatalogItem[],
  input: CatalogFilterInput
): ServiceCatalogItem[] {
  const term = normalize(input.query);

  return list.filter((service) => {
    if (term && !normalize(service.name).includes(term)) return false;

    if (
      input.category !== ALL_CATEGORIES &&
      service.category !== input.category
    ) {
      return false;
    }

    if (
      input.priceMin !== null &&
      (service.price === undefined || service.price < input.priceMin)
    ) {
      return false;
    }

    if (
      input.priceMax !== null &&
      (service.price === undefined || service.price > input.priceMax)
    ) {
      return false;
    }

    return true;
  });
}

/** Ordena el resultado ya filtrado sin tocar el catálogo original. */
export function sortCatalogServices(
  list: readonly ServiceCatalogItem[],
  sort: CatalogServiceSort
): ServiceCatalogItem[] {
  const sorted = [...list];

  if (sort === "price-asc" || sort === "price-desc") {
    return sorted.sort((a, b) => {
      /* Los servicios sin precio declarado van al final en cualquier
         dirección de orden. */
      if (a.price === undefined || b.price === undefined) {
        if (a.price === undefined && b.price === undefined) {
          return a.name.localeCompare(b.name);
        }
        return a.price === undefined ? 1 : -1;
      }

      const difference =
        sort === "price-asc" ? a.price - b.price : b.price - a.price;
      return difference || a.name.localeCompare(b.name);
    });
  }

  // "Recomendados": el orden del catálogo maestro (respuesta de la API).
  return sorted;
}

/** Rango de precios real del catálogo, redondeado a miles. */
export function catalogPriceBounds(
  services: readonly ServiceCatalogItem[]
): { min: number; max: number } {
  const prices = services
    .map((service) => service.price)
    .filter((price): price is number => price !== undefined);

  if (prices.length === 0) return { min: 0, max: 0 };

  return {
    min: Math.floor(Math.min(...prices) / 1000) * 1000,
    max: Math.ceil(Math.max(...prices) / 1000) * 1000,
  };
}

/** Convierte el valor de un campo de precio a número (vacío/inválido → null). */
export function parseCatalogPriceInput(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** `50000` → `$50.000` (formato determinista, sin depender del ICU del runtime). */
export function formatCatalogPrice(amount: number): string {
  const digits = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `$${digits}`;
}

/** `45` → `45 minutos` (duración declarada por el catálogo). */
export function formatCatalogDuration(minutes: number): string {
  return `${minutes} minutos`;
}
