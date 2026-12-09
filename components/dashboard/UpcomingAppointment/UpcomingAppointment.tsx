"use client";

import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import CalendarDays from "@/components/icons/calendar-days";
import DashboardSectionHeader from "@/components/dashboard/DashboardSectionHeader/DashboardSectionHeader";
import { usePets } from "@/lib/use-pets";
import { useServiceRequests } from "@/lib/service-requests-context";
import { summarizeNextAppointment } from "@/lib/service-request-summary";

/**
 * Próxima cita (columna izquierda del Dashboard): encabezado AGENDA /
 * Próxima cita con enlace a la agenda real (`/requests`) y el cuerpo de la
 * tarjeta.
 *
 * La cita sale de `useServiceRequests()`: `GET /api/service-requests` filtrado
 * a `confirmed` con `scheduledAt` futuro (la más próxima). Los nombres de
 * servicio y proveedor llegan resueltos del catálogo y el de la mascota de
 * `/api/pets`; la fecha es el `scheduledAt` real. Sin cita se conserva el
 * estado vacío del diseño y nunca se muestra una cita inventada.
 */
export default function UpcomingAppointment() {
  const { pets } = usePets();
  const { nextAppointment, loading, error, reload } = useServiceRequests();

  const petName = nextAppointment
    ? (pets.find((pet) => pet.id === nextAppointment.request.petId)?.name ??
      null)
    : null;
  const appointment = nextAppointment
    ? summarizeNextAppointment(nextAppointment, petName)
    : null;

  return (
    <section className="rounded-card-lg border border-border bg-surface p-6 shadow-card">
      <DashboardSectionHeader
        eyebrow="AGENDA"
        title="Próxima cita"
        action={
          <Link
            href="/requests"
            className="mt-1 flex shrink-0 items-center gap-1 text-nav font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
          >
            Ver agenda
          </Link>
        }
      />

      {loading ? (
        <article
          aria-busy="true"
          className="mt-5 flex flex-col items-start gap-4 rounded-card bg-surface-muted p-6"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
            <CalendarDays aria-hidden="true" className="size-5" />
          </span>
          <p role="status" className="text-support text-secondary">
            Cargando tu próxima cita…
          </p>
        </article>
      ) : error ? (
        <article
          role="alert"
          className="mt-5 flex flex-col items-start gap-4 rounded-card bg-surface-muted p-6"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
            <CalendarDays aria-hidden="true" className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="text-form-title text-ink">
              No pudimos cargar tu próxima cita
            </h3>
            <p className="text-support text-secondary">{error}</p>
          </div>
          <Button type="secondary" label="Reintentar" onClick={reload} />
        </article>
      ) : appointment ? (
        <article className="mt-5 flex flex-col gap-4 rounded-card bg-surface-muted p-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-input border border-border bg-surface px-2 py-2">
              <span className="text-badge font-bold uppercase text-accent-strong">
                {appointment.monthShort}
              </span>
              <span className="text-price font-bold leading-none text-primary-500">
                {appointment.day}
              </span>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h3 className="text-form-title text-ink">{appointment.title}</h3>
              <Badge type="success">Confirmada</Badge>
            </div>
          </div>

          <p className="text-support text-secondary">
            {appointment.scheduleLabel}
          </p>

          <Button
            type="secondary"
            label="Ver solicitud"
            href={`/requests/${appointment.id}`}
          />
        </article>
      ) : (
        <article className="mt-5 flex flex-col items-start gap-4 rounded-card bg-surface-muted p-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-emblem bg-chip text-primary-600">
            <CalendarDays aria-hidden="true" className="size-5" />
          </span>

          <div className="flex flex-col gap-1">
            <h3 className="text-form-title text-ink">
              Aún no tienes citas programadas
            </h3>
            <p className="text-support text-secondary">
              Cuando reserves un servicio para tus mascotas, tu próxima cita
              aparecerá aquí.
            </p>
          </div>

          <Button type="secondary" label="Explorar servicios" href="/services" />
        </article>
      )}
    </section>
  );
}
