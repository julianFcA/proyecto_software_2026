/**
 * Derivaciones de `ServiceRequest` para el Dashboard y Mis Mascotas.
 *
 * Las solicitudes llegan de `GET /api/service-requests` (DTO con `id` y
 * `scheduledAt` en ISO 8601). Este módulo no realiza peticiones ni conoce
 * componentes: solo decide qué solicitudes están activas, cuál es la próxima
 * cita y cómo se presenta su fecha.
 *
 * Reglas de dominio (`docs/database.md` §8.5):
 * - activas = `pending + confirmed`; `completed` y `cancelled` quedan fuera.
 * - próxima cita = `confirmed` con `scheduledAt` existente y futuro; entre
 *   varias, la de menor `scheduledAt`.
 */

import { UNAVAILABLE_RELATION_LABELS } from "@/lib/request-history";
import type { ServiceRequestDto } from "@/lib/service-requests-api";

/** Conteo por estado de las solicitudes reales del usuario autenticado. */
export interface ServiceRequestCounts {
  total: number;
  pending: number;
  confirmed: number;
  completed: number;
  cancelled: number;
  /** `pending + confirmed`: las que siguen en curso. */
  active: number;
}

/** Contar las solicitudes por estado. No muta ni ordena la lista. */
export function countServiceRequests(
  requests: readonly ServiceRequestDto[]
): ServiceRequestCounts {
  const counts: ServiceRequestCounts = {
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    active: 0,
  };

  for (const request of requests) {
    counts.total += 1;
    counts[request.status] += 1;
  }

  counts.active = counts.pending + counts.confirmed;

  return counts;
}

/**
 * Próxima cita: solo `confirmed` con `scheduledAt` válido y `>= now`.
 *
 * La comparación se hace con marcas de tiempo (`getTime()`), así que el valor
 * ISO se interpreta con la zona horaria del navegador y no se mezclan cadenas.
 * Las solicitudes `pending` nunca son una cita, aunque tengan fecha.
 */
export function findNextServiceAppointment(
  requests: readonly ServiceRequestDto[],
  now: Date = new Date()
): ServiceRequestDto | null {
  const nowTime = now.getTime();
  let next: ServiceRequestDto | null = null;
  let nextTime = Number.POSITIVE_INFINITY;

  for (const request of requests) {
    if (request.status !== "confirmed" || !request.scheduledAt) continue;

    const time = new Date(request.scheduledAt).getTime();

    if (Number.isNaN(time) || time < nowTime) continue;

    if (time < nextTime) {
      next = request;
      nextTime = time;
    }
  }

  return next;
}

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
] as const;

const MONTHS_LONG = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

const WEEKDAYS_LONG = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

/** Fecha y hora de una cita ya formateadas para la interfaz. */
export interface AppointmentDateTime {
  /** Día con dos dígitos (`"09"`). */
  day: string;
  /** Día sin relleno (`9`). */
  dayNumber: number;
  /** Mes corto en minúsculas (`"nov"`). */
  monthShort: string;
  /** Mes completo (`"noviembre"`). */
  monthLong: string;
  /** Día de la semana (`"Lunes"`). */
  weekday: string;
  /** Hora local `HH:MM` (`"10:30"`). */
  time: string;
  /** `"09 nov"`. */
  shortDate: string;
  /** `"Lunes, 9 de noviembre"`. */
  longDate: string;
  /** `"09 nov · 10:30"`. */
  dateTimeLabel: string;
}

/**
 * Formatear `scheduledAt` con los getters locales, igual que el historial: la
 * hora mostrada es la que eligió el usuario al crear la solicitud.
 * Devuelve `null` sin fecha o con una fecha inválida (nunca inventa valores).
 */
export function formatAppointmentDateTime(
  value?: string | null
): AppointmentDateTime | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  const dayNumber = date.getDate();
  const day = `${dayNumber}`.padStart(2, "0");
  const monthShort = MONTHS_SHORT[date.getMonth()];
  const monthLong = MONTHS_LONG[date.getMonth()];
  const weekday = WEEKDAYS_LONG[date.getDay()];
  const hours = `${date.getHours()}`.padStart(2, "0");
  const minutes = `${date.getMinutes()}`.padStart(2, "0");
  const time = `${hours}:${minutes}`;

  return {
    day,
    dayNumber,
    monthShort,
    monthLong,
    weekday,
    time,
    shortDate: `${day} ${monthShort}`,
    longDate: `${weekday}, ${dayNumber} de ${monthLong}`,
    dateTimeLabel: `${day} ${monthShort} · ${time}`,
  };
}

/** Próxima cita con los nombres que ya resolvió el proveedor de datos. */
export interface NextAppointmentView {
  request: ServiceRequestDto;
  serviceName: string | null;
  providerName: string | null;
}

/** Próxima cita lista para pintar en el Dashboard o en Mis Mascotas. */
export interface AppointmentSummary {
  /** `id` real de la solicitud (`/requests/[id]`). */
  id: string;
  /** `"Revisión veterinaria de Luna"` con los nombres disponibles. */
  title: string;
  day: string;
  monthShort: string;
  time: string;
  shortDate: string;
  dateTimeLabel: string;
  /** `"Lunes, 9 de noviembre · 10:30 h · Clínica VetVida"`. */
  scheduleLabel: string;
  petName: string | null;
  serviceName: string | null;
}

function appointmentTitle(
  serviceName: string | null,
  petName: string | null
): string {
  if (serviceName && petName) return `${serviceName} de ${petName}`;
  if (serviceName) return serviceName;
  if (petName) return `Cita de ${petName}`;

  return "Cita confirmada";
}

/**
 * Combinar la próxima cita con el nombre de la mascota para obtener los textos
 * de la UI. Los nombres ausentes del catálogo activo se omiten (nunca se
 * inventan); `serviceName`/`providerName` llegan resueltos desde el contexto y
 * el de la mascota desde `usePets`.
 */
export function summarizeNextAppointment(
  appointment: NextAppointmentView,
  petName?: string | null
): AppointmentSummary | null {
  const datetime = formatAppointmentDateTime(appointment.request.scheduledAt);

  if (!datetime) return null;

  const pet = petName?.trim() || null;
  const serviceName =
    appointment.serviceName ?? UNAVAILABLE_RELATION_LABELS.service;
  const scheduleParts = [
    datetime.longDate,
    `${datetime.time} h`,
    appointment.providerName,
  ].filter((part): part is string => Boolean(part));

  return {
    id: appointment.request.id,
    title: appointmentTitle(serviceName, pet),
    day: datetime.day,
    monthShort: datetime.monthShort,
    time: datetime.time,
    shortDate: datetime.shortDate,
    dateTimeLabel: datetime.dateTimeLabel,
    scheduleLabel: scheduleParts.join(" · "),
    petName: pet,
    serviceName: appointment.serviceName,
  };
}
