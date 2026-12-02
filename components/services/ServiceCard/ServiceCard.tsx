"use client";

import Image from "next/image";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Clock3 from "@/components/icons/clock-3";
import Heart from "@/components/icons/heart";
import PawPrint from "@/components/icons/paw-print";
import {
  formatCatalogDuration,
  formatCatalogPrice,
} from "@/components/services/catalog";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

export interface ServiceCardProps {
  service: ServiceCatalogItem;
  favorite: boolean;
  onToggleFavorite: (id: string) => void;
}

/**
 * Tarjeta de servicio del catálogo real (`GET /api/services`). Todo el
 * contenido viene del DTO (`id` ObjectId, `name`, `description`, `category`,
 * `imageUrl?`, `durationMinutes?`, `price?`); el favorito es un estado local de
 * la card gestionado por `ServicesExplorer`.
 *
 * Las filas del legacy que mostraban datos que el DTO no expone (proveedor
 * con slug, ubicación + distancia, rating) se retiraron en la migración: no se
 * fabrican valores.
 */
export default function ServiceCard({
  service,
  favorite,
  onToggleFavorite,
}: ServiceCardProps) {
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-card-lg border border-border bg-surface shadow-card transition-shadow hover:shadow-float">
      <div className="relative h-44 w-full overflow-hidden bg-surface-muted">
        {service.imageUrl ? (
          <Image
            src={service.imageUrl}
            alt={service.name}
            fill
            sizes="(min-width: 1536px) 30vw, (min-width: 1280px) 45vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-full items-center justify-center text-primary-600"
          >
            <PawPrint className="size-10" />
          </span>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge>{service.category}</Badge>

          <button
            type="button"
            aria-pressed={favorite}
            aria-label={
              favorite
                ? `Quitar ${service.name} de favoritos`
                : `Guardar ${service.name} en favoritos`
            }
            onClick={() => onToggleFavorite(service.id)}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-secondary shadow-card transition-colors hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            <Heart
              aria-hidden="true"
              className={
                favorite
                  ? "size-[18px] fill-accent text-accent"
                  : "size-[18px]"
              }
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-col gap-1">
          <h3 className="text-service-name font-bold text-primary-500">
            {service.name}
          </h3>
          <p className="text-control-sm text-secondary">{service.description}</p>
        </div>

        {service.durationMinutes !== undefined ? (
          <p className="flex items-center gap-1.5 text-support text-secondary">
            <Clock3
              aria-hidden="true"
              className="size-4 shrink-0 text-primary-600"
            />
            {formatCatalogDuration(service.durationMinutes)}
          </p>
        ) : null}

        <div className="mt-auto flex flex-col gap-3 border-t border-border pt-3">
          <p className="flex flex-wrap items-baseline gap-x-1">
            {service.price !== undefined ? (
              <>
                <span className="text-note text-secondary">Desde</span>
                <span className="text-price font-bold text-primary-500">
                  {formatCatalogPrice(service.price)}
                </span>
              </>
            ) : (
              <span className="text-note text-secondary">
                Precio no disponible
              </span>
            )}
          </p>

          <Button
            type="secondary"
            label="Ver Detalles"
            href={`/services/${service.id}`}
            className="w-full justify-center"
          />
        </div>
      </div>
    </article>
  );
}
