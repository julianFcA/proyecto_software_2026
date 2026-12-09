import Button from "@/components/ui/Button";
import { formatCatalogPrice } from "@/components/services/catalog";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

export interface ProviderBookingCardProps {
  /**
   * `_id` real del proveedor; es el único ID que envía el CTA. El servicio lo
   * elige el usuario en el flujo de solicitud: el "Desde" es informativo y no
   * selecciona nada.
   */
  providerId: string;
  /** Servicios activos del proveedor, resueltos por `ProviderService` activo. */
  services: readonly ServiceCatalogItem[];
}

/**
 * Servicio de menor precio declarado. Las ofertas sin `price` no compiten por
 * el "Desde": no se puede comparar un precio que el catálogo no declara.
 */
function lowestPricedService(
  services: readonly ServiceCatalogItem[]
): ServiceCatalogItem | undefined {
  return services.reduce<ServiceCatalogItem | undefined>((lowest, service) => {
    if (service.price === undefined) return lowest;
    if (lowest === undefined || lowest.price === undefined) return service;
    return service.price < lowest.price ? service : lowest;
  }, undefined);
}

/**
 * Card de reserva (columna derecha): propuesta, precio "Desde" y CTA principal
 * hacia el flujo real de solicitud.
 *
 * Restaura la composición de `34e9d4a` con datos reales únicamente: el "Desde"
 * es el `Service.price` mínimo de los servicios activos que ofrece el
 * proveedor (información comercial, no una preselección) y el CTA transporta
 * solo `providerId` al flujo de solicitud, donde el usuario elige el servicio
 * explícitamente.
 * No se pintan disponibilidad, tiempo de respuesta ni horarios porque el
 * modelo no los declara; sin servicios activos el CTA queda deshabilitado y no
 * se muestra ningún precio.
 */
export default function ProviderBookingCard({
  providerId,
  services,
}: ProviderBookingCardProps) {
  const pricedService = lowestPricedService(services);
  const requestHref =
    services.length > 0 ? `/services/request?providerId=${providerId}` : null;
  const priceFrom = pricedService?.price;

  return (
    <section className="flex flex-col gap-4 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-form-title text-primary-500">
          Su bienestar empieza aquí
        </h2>
        <p className="text-support text-secondary">
          Cuéntanos qué necesita tu mascota y encuentra el mejor momento para su
          visita.
        </p>
      </div>

      {priceFrom !== undefined ? (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-support text-secondary">Desde</span>
          <span className="text-price font-bold text-primary-500">
            {formatCatalogPrice(priceFrom)}
          </span>
        </div>
      ) : null}

      <Button
        href={requestHref ?? undefined}
        state={requestHref ? "default" : "disabled"}
        label="Solicitar Servicio"
        className="w-full justify-center"
      />
    </section>
  );
}
