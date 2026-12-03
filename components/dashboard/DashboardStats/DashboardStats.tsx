"use client";

import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import CalendarDays from "@/components/icons/calendar-days";
import ChevronRight from "@/components/icons/chevron-right";
import ClipboardList from "@/components/icons/clipboard-list";
import PawPrint from "@/components/icons/paw-print";
import { usePets } from "@/lib/use-pets";
import { useServiceRequests } from "@/lib/service-requests-context";
import { summarizeNextAppointment } from "@/lib/service-request-summary";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface Stat {
  /** Dato que alimenta la tarjeta. */
  key: "pets" | "appointments" | "requests";
  label: string;
  icon: IconComponent;
  color: string;
}

const STATS: readonly Stat[] = [
  {
    key: "pets",
    label: "Mascotas registradas",
    icon: PawPrint,
    color: "bg-chip text-primary-600",
  },
  {
    key: "appointments",
    label: "Próxima cita",
    icon: CalendarDays,
    color: "bg-accent-warm text-accent-strong",
  },
  {
    key: "requests",
    label: "Solicitudes activas",
    icon: ClipboardList,
    color: "bg-blue-soft text-blue-steel",
  },
];

/** Valor no disponible: no hay dato (cita inexistente o error de la API). */
const UNAVAILABLE = "—";

/** Valor mientras la fuente todavía está cargando. */
const PENDING = "…";

/**
 * Resumen del Dashboard: tres tarjetas con chip de icono, número, etiqueta y
 * chevron, sobre el patrón de tarjeta del design system (blanca, borde
 * `#dce7e3`, radio 16, `--shadow-card`).
 *
 * Los tres datos son reales: las mascotas se leen de `/api/pets` con
 * `usePets`, y las solicitudes, la próxima cita confirmada y su fecha salen de
 * `useServiceRequests()` (`GET /api/service-requests`). Sin próxima cita se
 * conserva el guion del estado vacío; nunca se muestra una cita inventada.
 */
export default function DashboardStats() {
  const {
    pets,
    loading: petsLoading,
    error: petsError,
  } = usePets();
  const {
    activeCount,
    nextAppointment,
    loading: requestsLoading,
    error: requestsError,
  } = useServiceRequests();

  const appointment = nextAppointment
    ? summarizeNextAppointment(nextAppointment)
    : null;

  const valueFor = (stat: Stat): string | number => {
    switch (stat.key) {
      case "pets":
        if (petsError) return UNAVAILABLE;
        return petsLoading ? PENDING : pets.length;
      case "appointments":
        if (requestsError) return UNAVAILABLE;
        return requestsLoading
          ? PENDING
          : (appointment?.shortDate ?? UNAVAILABLE);
      case "requests":
        if (requestsError) return UNAVAILABLE;
        return requestsLoading ? PENDING : (activeCount ?? UNAVAILABLE);
    }
  };

  return (
    <section aria-label="Resumen de tu actividad">
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {STATS.map((stat) => {
          const { label, icon: Icon, color } = stat;

          return (
            <li key={label}>
              <div className="flex items-center gap-4 rounded-card border border-border bg-surface p-5 shadow-card ">
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-chip bg-chip",
                    color,
                  )}
                >
                  <Icon aria-hidden="true" className="size-6" />
                </span>

                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-price font-bold leading-none text-primary-500">
                    {valueFor(stat)}
                  </span>
                  <span className="text-support text-secondary">{label}</span>
                </div>

                <ChevronRight
                  aria-hidden="true"
                  className="ml-auto size-4 shrink-0 text-secondary"
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
