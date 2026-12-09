import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/cn";
import CalendarDays from "@/components/icons/calendar-days";
import ClipboardList from "@/components/icons/clipboard-list";
import PawPrint from "@/components/icons/paw-print";
import type { Pet } from "@/lib/pets";
import { useServiceRequests } from "@/lib/service-requests-context";
import {
  countServiceRequests,
  summarizeNextAppointment,
  type ServiceRequestCounts,
} from "@/lib/service-request-summary";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

interface PetStat {
  label: string;
  value: string;
  description: string;
  icon: IconComponent;
  /** Chip del icono: verde del sistema o acento cálido para la cita. */
  tone: "primary" | "accent";
}

const TONE_CLASSES: Record<PetStat["tone"], string> = {
  primary: "bg-chip text-primary-600",
  accent: "bg-accent-warm text-accent-strong",
};

/** `0 pendientes · 1 confirmada` con los conteos reales. */
function describeActiveRequests(counts: ServiceRequestCounts): string {
  if (counts.active === 0) return "Sin solicitudes en curso";

  const pending = `${counts.pending} ${
    counts.pending === 1 ? "pendiente" : "pendientes"
  }`;
  const confirmed = `${counts.confirmed} ${
    counts.confirmed === 1 ? "confirmada" : "confirmadas"
  }`;

  return `${pending} · ${confirmed}`;
}

export interface MyPetsStatsProps {
  /** Número real de mascotas persistidas. */
  petCount: number;
  /** Mascotas cargadas por `MyPetsView`; solo para nombrar la cita. */
  pets: readonly Pet[];
}

/**
 * Resumen de la página Mis Mascotas: tres tarjetas horizontales con etiqueta,
 * valor, descripción y chip de icono a la derecha.
 *
 * Solo se renderiza cuando existen mascotas (`pets.length > 0`); el total se
 * calcula desde la colección local. Las solicitudes activas y la próxima cita
 * salen de `useServiceRequests()`: activas son `pending + confirmed`, y la
 * cita es la `confirmed` futura más próxima con el nombre real de la mascota y
 * del servicio. Sin dato se muestra «—», nunca un valor de referencia.
 *
 * Reutiliza el patrón de tarjeta del design system (blanca, borde `#dce7e3`,
 * radio 16, `--shadow-card`). En tablet se resuelve en dos columnas y la
 * tercera tarjeta ocupa la fila completa para conservar la legibilidad; en
 * desktop vuelven a tres columnas.
 */
export default function MyPetsStats({ petCount, pets }: MyPetsStatsProps) {
  const { requests, loading, error, nextAppointment } = useServiceRequests();

  const counts = countServiceRequests(requests);
  const petName = nextAppointment
    ? (pets.find((pet) => pet.id === nextAppointment.request.petId)?.name ??
      null)
    : null;
  const appointment = nextAppointment
    ? summarizeNextAppointment(nextAppointment, petName)
    : null;
  const unavailable = Boolean(error);

  const stats: readonly PetStat[] = [
    {
      label: "Total de mascotas registradas",
      value: String(petCount),
      description: "Toda tu familia, en un solo lugar",
      icon: PawPrint,
      tone: "primary",
    },
    {
      label: "Solicitudes activas",
      value: loading ? "…" : unavailable ? "—" : String(counts.active),
      description:
        loading || unavailable
          ? "Pendientes y confirmadas"
          : describeActiveRequests(counts),
      icon: ClipboardList,
      tone: "primary",
    },
    {
      label: "Próxima cita",
      value: loading
        ? "…"
        : unavailable
          ? "—"
          : (appointment?.dateTimeLabel ?? "—"),
      description:
        loading || unavailable
          ? "Citas confirmadas"
          : appointment
            ? ([appointment.petName, appointment.serviceName]
                .filter(Boolean)
                .join(" · ") || "Cita confirmada")
            : "Sin citas programadas",
      icon: CalendarDays,
      tone: "accent",
    },
  ];

  return (
    <section aria-label="Resumen de tus mascotas">
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {stats.map(({ label, value, description, icon: Icon, tone }, index) => (
          <li
            key={label}
            className={cn(index === 2 && "md:col-span-2 xl:col-span-1")}
          >
            <article className="flex h-full items-start justify-between gap-4 rounded-card border border-border bg-surface p-5 shadow-card">
              <div className="flex min-w-0 flex-col gap-1.5">
                <p className="text-note text-secondary">{label}</p>
                <p className="text-price font-bold leading-tight text-primary-500">
                  {value}
                </p>
                <p className="text-note text-secondary">{description}</p>
              </div>

              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-chip",
                  TONE_CLASSES[tone],
                )}
              >
                <Icon aria-hidden="true" className="size-5" />
              </span>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
