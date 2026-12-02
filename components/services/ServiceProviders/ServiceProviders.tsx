"use client";

import HeartHandshake from "@/components/icons/heart-handshake";
import Info from "@/components/icons/info";
import Select, { type SelectOption } from "@/components/ui/Select";
import ServiceProviderCard from "@/components/services/ServiceProviderCard/ServiceProviderCard";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

export interface ServiceProvidersProps {
  /** Proveedores activos que ofrecen el servicio (`provider.id` real). */
  providers: readonly ProviderCatalogItem[];
  /** `id` del proveedor elegido (vacío = sin elección). */
  selectedProviderId: string;
  onSelect: (providerId: string) => void;
}

/** Contenedor del bloque, heredado del card de proveedor del detalle legacy. */
const CARD_CLASSES = "flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4";

const CHIP_CLASSES =
  "flex size-9 shrink-0 items-center justify-center rounded-emblem bg-surface text-primary-600";

/**
 * Proveedores reales del servicio en el detalle:
 *
 * - **0**: estado explícito "sin proveedores disponibles" (el CTA de
 *   `ServiceInfo` queda deshabilitado).
 * - **1**: se muestra con `ServiceProviderCard` y queda seleccionado.
 * - **Varios**: `Select` para elegir explícitamente (`provider.id` como valor)
 *   y ficha del proveedor elegido; nada se preselecciona de forma arbitraria.
 */
export default function ServiceProviders({
  providers,
  selectedProviderId,
  onSelect,
}: ServiceProvidersProps) {
  if (providers.length === 0) {
    return (
      <div className={CARD_CLASSES}>
        <div className="flex items-start gap-3">
          <span className={CHIP_CLASSES}>
            <Info aria-hidden="true" className="size-4.5" />
          </span>
          <p className="text-control-sm text-secondary">
            Este servicio no tiene proveedores disponibles actualmente.
          </p>
        </div>
      </div>
    );
  }

  if (providers.length === 1) {
    const [provider] = providers;

    return (
      <div className={CARD_CLASSES}>
        <ServiceProviderCard provider={provider} />
      </div>
    );
  }

  const selectedProvider = providers.find(
    (provider) => provider.id === selectedProviderId
  );
  const options: SelectOption[] = providers.map((provider) => ({
    value: provider.id,
    label: provider.businessName ?? provider.name,
  }));

  return (
    <div className={CARD_CLASSES}>
      <div className="flex items-start gap-3">
        <span className={CHIP_CLASSES}>
          <HeartHandshake aria-hidden="true" className="size-4.5" />
        </span>

        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-note text-secondary">Servicio ofrecido por</p>
          <p className="text-control-sm font-bold text-body">
            {providers.length} proveedores disponibles
          </p>
        </div>
      </div>

      <Select
        label="Proveedor"
        options={options}
        value={selectedProviderId}
        onChange={onSelect}
        placeholder="Elige un proveedor"
      />

      {selectedProvider ? (
        <div className="border-t border-border pt-3">
          <ServiceProviderCard
            provider={selectedProvider}
            title="Proveedor seleccionado"
          />
        </div>
      ) : (
        <p className="text-note text-secondary">
          Elige un proveedor para solicitar el servicio.
        </p>
      )}
    </div>
  );
}
