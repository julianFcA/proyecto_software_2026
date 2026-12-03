import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ArrowRight from "@/components/icons/arrow-right";
import CalendarDays from "@/components/icons/calendar-days";
import type { Pet } from "@/lib/pets";
import { useServiceRequests } from "@/lib/service-requests-context";
import { summarizeNextAppointment } from "@/lib/service-request-summary";

export interface UpcomingRequestProps {
  /** Mascotas cargadas por `MyPetsView`; solo para nombrar la cita. */
  pets: readonly Pet[];
}

/**
 * Próxima solicitud confirmada: fecha en bloque, servicio y estado, detalle
 * de la cita y enlace a la solicitud real.
 *
 * Usa la misma definición que el Dashboard (`useServiceRequests()`): la
 * solicitud `confirmed` con `scheduledAt` futuro y más próximo. Los nombres de
 * mascota, servicio y proveedor son reales; sin cita se muestra el estado
 * vacío, sin datos inventados. La carga y el error de la API tienen estados
 * propios.
 */
export default function UpcomingRequest({ pets }: UpcomingRequestProps) {
  const { nextAppointment, loading, error, reload } = useServiceRequests();

  const petName = nextAppointment
    ? (pets.find((pet) => pet.id === nextAppointment.request.petId)?.name ??
      null)
    : null;
  const appointment = nextAppointment
    ? summarizeNextAppointment(nextAppointment, petName)
    : null;

  if (loading) {
    return (
      <article
        aria-busy="true"
        className="flex h-full flex-col justify-center gap-4 rounded-card border border-border bg-surface p-4 shadow-card xl:p-5"
      >
        <p role="status" className="text-note text-secondary">
          Cargando tu próxima solicitud…
        </p>
      </article>
    );
  }

  if (error) {
    return (
      <article
        role="alert"
        className="flex h-full flex-col justify-center gap-3 rounded-card border border-accent bg-surface p-4 shadow-card xl:p-5"
      >
        <h2 className="text-control-sm font-bold text-primary-500">
          No pudimos cargar tu próxima solicitud
        </h2>
        <p className="text-note text-secondary">{error}</p>
        <Button
          type="secondary"
          label="Reintentar"
          onClick={reload}
          className="self-start"
        />
      </article>
    );
  }

  if (!appointment) {
    return (
      <article className="flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card md:flex-row md:items-center md:gap-5 xl:p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
          <CalendarDays aria-hidden="true" className="size-5" />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-control-sm font-bold text-ink">
            Aún no tienes citas confirmadas
          </h2>
          <p className="text-note text-secondary">
            Cuando confirmes una solicitud, tu próxima cita aparecerá aquí.
          </p>
        </div>

        <Button
          type="secondary"
          label="Explorar servicios"
          href="/services"
          className="self-end md:self-auto"
        />
      </article>
    );
  }

  return (
    <article className="flex h-full flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card md:flex-row md:items-center md:gap-5 xl:p-5">
      <div className="flex w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-input border border-border bg-surface px-2 py-2">
        <span className="text-badge font-bold uppercase text-accent-strong">
          {appointment.monthShort}
        </span>
        <span className="text-price font-bold leading-none text-primary-500">
          {appointment.day}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-control-sm font-bold text-ink">
            {appointment.title}
          </h2>
          <Badge type="success">Confirmada</Badge>
        </div>
        <p className="text-note text-secondary">{appointment.scheduleLabel}</p>
      </div>

      <Link
        href={`/requests/${appointment.id}`}
        className="flex shrink-0 items-center gap-2 self-end text-label font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 md:self-auto"
      >
        Ver solicitud
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  );
}
