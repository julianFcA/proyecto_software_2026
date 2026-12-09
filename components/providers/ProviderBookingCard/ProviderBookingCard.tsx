import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Clock3 from "@/components/icons/clock-3";
import { formatCatalogPrice } from "@/components/services/catalog";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
} from "@/lib/service-requests-api";

export interface ProviderBookingCardProps {
  /**
   * Proveedor real del detalle. El CTA envía únicamente su `_id`: el servicio
   * lo elige el usuario en el flujo de solicitud.
   */
  provider: ProviderCatalogItem;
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
 * Card de reserva (columna derecha): disponibilidad, propuesta, precio "Desde",
 * CTA principal y tiempo de respuesta.
 *
 * El estado de la agenda sale de `acceptingNewAppointments`, nunca de `active`.
 * El "Desde" es el `Service.price` mínimo de los servicios activos y el CTA
 * transporta solo `providerId`; el usuario elige el servicio en el formulario.
 * Los bloques sin dato real no se pintan.
 */
export default function ProviderBookingCard({
  provider,
  services,
}: ProviderBookingCardProps) {
  const pricedService = lowestPricedService(services);
  const requestHref =
    services.length > 0
      ? `/services/request?providerId=${provider.id}`
      : null;
  const priceFrom = pricedService?.price;
  const acceptsAppointments = provider.acceptingNewAppointments;

  return (
    <section className="flex flex-col gap-4 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6">
      {acceptsAppointments !== undefined ? (
        acceptsAppointments ? (
          <Badge type="success" showIndicator>
            Disponible para nuevas citas
          </Badge>
        ) : (
          <Badge type="disabled" showIndicator>
            Agenda completa por ahora
          </Badge>
        )
      ) : null}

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

      {provider.responseTime ? (
        <p className="flex items-center justify-center gap-1.5 text-center text-note text-secondary">
          <Clock3 aria-hidden="true" className="size-4 shrink-0" />
          {provider.responseTime}
        </p>
      ) : null}
    </section>
  );
}
