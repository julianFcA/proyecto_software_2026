import Button from "@/components/ui/Button";
import Clock3 from "@/components/icons/clock-3";
import MapPin from "@/components/icons/map-pin";
import ShieldCheck from "@/components/icons/shield-check";
import Star from "@/components/icons/star";
import ServiceProviders from "@/components/services/ServiceProviders/ServiceProviders";
import ServiceAvailability from "@/components/services/ServiceAvailability/ServiceAvailability";
import {
  formatCatalogDuration,
  formatCatalogRating,
} from "@/components/services/catalog";
import type {
  ProviderCatalogItem,
  ServiceCatalogItem,
} from "@/lib/service-requests-api";

export interface ServiceInfoProps {
  service: ServiceCatalogItem;
  /**
   * Proveedor de la oferta, decidido por la URL (`?providerId=`) o resuelto
   * sin ambigüedad cuando el servicio tiene un único proveedor activo.
   */
  selectedProvider?: ProviderCatalogItem;
  /** Otros proveedores activos del mismo servicio (información secundaria). */
  otherProviders: readonly ProviderCatalogItem[];
}

/**
 * Columna derecha del detalle (catálogo real): categoría, título, valoración
 * del proveedor, descripción, información rápida (duración y ciudad),
 * proveedor de la oferta y CTA hacia Solicitar Servicio.
 *
 * La valoración y la ciudad son las del proveedor de la oferta
 * (`Provider.rating`/`reviewCount`/`city`), no del servicio: se omiten cuando
 * el proveedor no las declara o cuando no hay proveedor elegido.
 *
 * No hay selector: la navegación desde una card ya trae al proveedor
 * (`?providerId=`), y sin él la página solo muestra los disponibles como
 * enlaces (`ServiceProviders`). El CTA transporta la oferta completa por URL:
 * `/services/request?serviceId=<ObjectId>&providerId=<ObjectId>`, de modo que
 * el formulario recibe el servicio y el proveedor ya elegidos. Sin oferta
 * elegida (0 disponibles o varios sin elección) el botón queda deshabilitado.
 */
export default function ServiceInfo({
  service,
  selectedProvider,
  otherProviders,
}: ServiceInfoProps) {
  const requestHref = selectedProvider
    ? `/services/request?serviceId=${service.id}&providerId=${selectedProvider.id}`
    : null;
  const providerRating = selectedProvider?.rating;
  const providerReviewCount = selectedProvider?.reviewCount;
  const providerCity = selectedProvider?.city;

  return (
    <section
      aria-labelledby="service-detail-title"
      className="flex min-w-0 flex-col gap-5 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6"
    >
      <div className="flex flex-col gap-3">
        <p className="flex items-center gap-1.5 text-eyebrow font-bold uppercase text-primary-600">
          <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
          {service.category}
        </p>

        <h1
          id="service-detail-title"
          className="text-h2 font-bold text-primary-500"
        >
          {service.name}
        </h1>

        {providerRating !== undefined ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Star
              aria-hidden="true"
              className="size-4 shrink-0 fill-accent text-accent"
            />
            <span className="text-control-sm font-bold text-body">
              {formatCatalogRating(providerRating)}
            </span>
            {providerReviewCount !== undefined ? (
              <span className="text-support text-secondary">
                · {providerReviewCount} reseñas
              </span>
            ) : null}
          </p>
        ) : null}

        <p className="text-description text-secondary">{service.description}</p>
      </div>

      {service.durationMinutes !== undefined || providerCity !== undefined ? (
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {service.durationMinutes !== undefined ? (
            <li className="flex items-center gap-1.5 text-note text-secondary">
              <Clock3
                aria-hidden="true"
                className="size-4 shrink-0 text-primary-600"
              />
              {formatCatalogDuration(service.durationMinutes)}
            </li>
          ) : null}

          {providerCity !== undefined ? (
            <li className="flex items-center gap-1.5 text-note text-secondary">
              <MapPin
                aria-hidden="true"
                className="size-4 shrink-0 text-primary-600"
              />
              {providerCity}
            </li>
          ) : null}
        </ul>
      ) : null}

      <ServiceProviders
        service={service}
        selectedProvider={selectedProvider}
        otherProviders={otherProviders}
      />

      <ServiceAvailability />

      <Button
        href={requestHref ?? undefined}
        state={requestHref ? "default" : "disabled"}
        label="Solicitar Servicio"
        className="w-full justify-center"
      />
    </section>
  );
}
