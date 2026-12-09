import Image from "next/image";
import Badge from "@/components/ui/Badge";
import MapPin from "@/components/icons/map-pin";
import PawPrint from "@/components/icons/paw-print";
import Star from "@/components/icons/star";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ProviderOverviewProps {
  /** Proveedor activo tal como lo serializa `GET /api/providers`. */
  provider: ProviderCatalogItem;
  /**
   * Categorías de los servicios activos del proveedor, en el orden recibido.
   * Alimentan el antetítulo: `Provider` no declara categoría propia, así que se
   * deriva de `Service.category` (sin duplicados).
   */
  categories: readonly string[];
}

/**
 * Hero del proveedor: imagen principal, sello de verificación, antetítulo de
 * categoría, nombre comercial, razón social, valoración, ciudad, descripción y
 * tres estadísticas.
 *
 * Todos los bloques se pintan solo si `Provider` los declara. Un proveedor sin
 * `verified` o sin `stats` conserva la tarjeta y oculta únicamente esas filas:
 * no se inventan valores ni se usa `active` como sustituto.
 */
export default function ProviderOverview({
  provider,
  categories,
}: ProviderOverviewProps) {
  const displayName = provider.businessName ?? provider.name;
  const categoryLabel = [...new Set(categories)].join(" · ");
  const showLegalName =
    provider.businessName !== undefined &&
    provider.businessName !== provider.name;
  const hasMeta = provider.rating !== undefined || provider.city !== undefined;
  const stats = provider.stats ?? [];

  return (
    <section className="overflow-hidden rounded-card-lg border border-border bg-surface shadow-card">
      <div className="relative aspect-2/1 w-full bg-chip">
        {provider.imageUrl ? (
          <Image
            src={provider.imageUrl}
            alt={displayName}
            fill
            preload
            sizes="(min-width: 1280px) 680px, (min-width: 768px) 80vw, 100vw"
            className="object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-full items-center justify-center text-primary-600"
          >
            <PawPrint className="size-12" />
          </span>
        )}

        {provider.verified ? (
          <Badge
            type="success"
            showIndicator
            className="absolute left-4 top-4 xl:left-6 xl:top-6"
          >
            Proveedor verificado
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-col gap-5 p-5 xl:p-6">
        <div className="flex flex-col gap-1">
          {categoryLabel ? (
            <p className="text-eyebrow font-bold uppercase text-primary-600">
              {categoryLabel}
            </p>
          ) : null}

          <h1 className="text-h2 text-primary-500">{displayName}</h1>
          {showLegalName ? (
            <p className="text-note text-secondary">{provider.name}</p>
          ) : null}
        </div>

        {hasMeta ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-support text-secondary">
            {provider.rating !== undefined ? (
              <span className="flex items-center gap-1.5">
                <Star
                  aria-hidden="true"
                  className="size-4 fill-accent text-accent"
                />
                <span className="font-bold text-body">
                  {provider.rating.toString().replace(".", ",")}
                </span>
                {provider.reviewCount !== undefined ? (
                  <span>({provider.reviewCount} reseñas)</span>
                ) : null}
              </span>
            ) : null}

            {provider.rating !== undefined && provider.city !== undefined ? (
              <span aria-hidden="true">·</span>
            ) : null}

            {provider.city !== undefined ? (
              <span className="flex items-center gap-1.5">
                <MapPin aria-hidden="true" className="size-4 text-secondary" />
                {provider.city}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="text-control-sm text-secondary">{provider.description}</p>

        {stats.length > 0 ? (
          <ul className="grid grid-cols-3 gap-3 border-t border-border pt-5">
            {stats.map(({ value, label }) => (
              <li key={label} className="flex min-w-0 flex-col gap-1">
                <span className="text-price font-bold leading-none text-primary-500">
                  {value}
                </span>
                <span className="text-note text-secondary">{label}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
