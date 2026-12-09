import Clock3 from "@/components/icons/clock-3";
import type { ProviderOpeningHour } from "@/lib/models/provider";

export interface ProviderHoursProps {
  /** Filas de horario reales del proveedor. */
  openingHours?: readonly ProviderOpeningHour[];
  /** Nota al pie de los horarios. */
  openingHoursNote?: string;
}

/**
 * Card "Horarios de atención": filas día/rango con la nota de atención.
 *
 * Se omite por completo si `Provider` no declara horarios; no se rellena con
 * horarios de ejemplo. La composición histórica se conserva para cuando el
 * dato exista.
 */
export default function ProviderHours({
  openingHours,
  openingHoursNote,
}: ProviderHoursProps) {
  if (!openingHours || openingHours.length === 0) return null;

  return (
    <section className="rounded-card-lg border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2">
        <Clock3 aria-hidden="true" className="size-4 shrink-0 text-primary-600" />
        <h2 className="text-nav font-bold text-ink">Horarios de atención</h2>
      </div>

      <dl className="mt-4 flex flex-col gap-3">
        {openingHours.map(({ days, hours }) => (
          <div
            key={days}
            className="flex items-center justify-between gap-4 text-control-sm"
          >
            <dt className="text-secondary">{days}</dt>
            <dd className="font-bold whitespace-nowrap text-ink">{hours}</dd>
          </div>
        ))}
      </dl>

      {openingHoursNote ? (
        <p className="mt-4 border-t border-border pt-3 text-note text-secondary">
          {openingHoursNote}
        </p>
      ) : null}
    </section>
  );
}
