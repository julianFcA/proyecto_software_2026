import type {
  ProviderDocument,
  ProviderOpeningHour,
  ProviderSocial,
  ProviderStat,
  ProviderVisitDetail,
} from "@/lib/models";

/**
 * Representación JSON de un proveedor del catálogo.
 *
 * `_id` se serializa como `id` (texto hexadecimal) y los campos opcionales solo
 * se incluyen cuando existen. No se exponen campos internos de persistencia
 * (`active`, `createdAt`, `updatedAt`).
 */
export type ProviderResponse = {
  id: string;
  name: string;
  businessName?: string;
  description: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
  verified?: boolean;
  stats?: ProviderStat[];
  acceptingNewAppointments?: boolean;
  responseTime?: string;
  openingHours?: ProviderOpeningHour[];
  openingHoursNote?: string;
  socials?: ProviderSocial[];
  visitInfo?: ProviderVisitDetail[];
};

/** Copiar una lista opcional solo si tiene elementos. */
function copyList<T>(items: readonly T[] | undefined): T[] | undefined {
  return items && items.length > 0 ? items.map((item) => ({ ...item })) : undefined;
}

/** Convertir el documento almacenado en el DTO público del catálogo. */
export function toProviderResponse(provider: ProviderDocument): ProviderResponse {
  const response: ProviderResponse = {
    id: provider._id.toHexString(),
    name: provider.name,
    description: provider.description,
  };

  if (provider.businessName !== undefined) {
    response.businessName = provider.businessName;
  }

  if (provider.phone !== undefined) {
    response.phone = provider.phone;
  }

  if (provider.email !== undefined) {
    response.email = provider.email;
  }

  if (provider.address !== undefined) {
    response.address = provider.address;
  }

  if (provider.city !== undefined) {
    response.city = provider.city;
  }

  if (provider.imageUrl !== undefined) {
    response.imageUrl = provider.imageUrl;
  }

  if (provider.rating !== undefined) {
    response.rating = provider.rating;
  }

  if (provider.reviewCount !== undefined) {
    response.reviewCount = provider.reviewCount;
  }

  if (provider.verified !== undefined) {
    response.verified = provider.verified;
  }

  const stats = copyList(provider.stats);
  if (stats) response.stats = stats;

  if (provider.acceptingNewAppointments !== undefined) {
    response.acceptingNewAppointments = provider.acceptingNewAppointments;
  }

  if (provider.responseTime !== undefined) {
    response.responseTime = provider.responseTime;
  }

  const openingHours = copyList(provider.openingHours);
  if (openingHours) response.openingHours = openingHours;

  if (provider.openingHoursNote !== undefined) {
    response.openingHoursNote = provider.openingHoursNote;
  }

  const socials = copyList(provider.socials);
  if (socials) response.socials = socials;

  const visitInfo = copyList(provider.visitInfo);
  if (visitInfo) response.visitInfo = visitInfo;

  return response;
}
