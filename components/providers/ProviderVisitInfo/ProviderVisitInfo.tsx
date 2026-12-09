import type { ComponentType, SVGProps } from "react";
import CalendarCheck from "@/components/icons/calendar-check";
import Check from "@/components/icons/check";
import MapPin from "@/components/icons/map-pin";
import type { ProviderVisitDetail } from "@/lib/models/provider";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/** Iconos de presentación, en el orden en que llegan los datos. */
const VISIT_ICONS: readonly IconComponent[] = [MapPin, Check, CalendarCheck];

export interface ProviderVisitInfoProps {
  /** Beneficios o datos de acceso reales del proveedor. */
  items?: readonly ProviderVisitDetail[];
}

/**
 * Banner "Una visita sin complicaciones": encabezado a la izquierda y los
 * datos de acceso en fila con divisores desde `xl`; apilado en mobile y tablet.
 *
 * Se omite por completo si el proveedor no declara `visitInfo`. Los iconos son
 * solo presentación; el texto sale siempre de MongoDB.
 */
export default function ProviderVisitInfo({
  items,
}: ProviderVisitInfoProps) {
  if (!items || items.length === 0) return null;

  return (
    <section
      aria-labelledby="provider-visit-title"
      className="flex min-w-0 flex-col gap-5 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:flex-row xl:items-center xl:gap-6 xl:px-6"
    >
      <div className="flex flex-col gap-1 xl:w-56 xl:shrink-0">
        <h2
          id="provider-visit-title"
          className="text-nav font-bold text-primary-500"
        >
          Una visita sin complicaciones
        </h2>
        <p className="text-support text-secondary">
          Todo listo antes de salir de casa.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-4 border-t border-border pt-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border md:border-t-0 md:pt-0 xl:flex-1">
        {items.map(({ title, description }, index) => {
          const Icon = VISIT_ICONS[index % VISIT_ICONS.length];

          return (
            <li
              key={`${title}-${index}`}
              className="flex gap-3 md:px-5 md:first:pl-0 md:last:pr-0"
            >
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-primary-600"
              />

              <div className="flex min-w-0 flex-col gap-0.5">
                <h3 className="text-control-sm font-bold text-body">{title}</h3>
                <p className="text-note text-secondary">{description}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
