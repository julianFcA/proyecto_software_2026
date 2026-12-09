import type { ObjectId } from "mongodb";

/** Colección MongoDB de proveedores (datos predeterminados por seed). */
export const PROVIDERS_COLLECTION = "providers";

/** Dato destacado del proveedor (años, mascotas, satisfacción). */
export type ProviderStat = {
  value: string;
  label: string;
};

/** Fila del horario de atención. */
export type ProviderOpeningHour = {
  days: string;
  hours: string;
};

/** Red social del proveedor (solo etiqueta y enlace). */
export type ProviderSocial = {
  label: string;
  href: string;
};

/** Beneficio o dato de acceso para la visita al proveedor. */
export type ProviderVisitDetail = {
  title: string;
  description: string;
};

/**
 * Documento de la colección `providers`.
 *
 * Todos los campos son datos de demostración del prototipo académico; no
 * representan negocios reales. Los campos nuevos son opcionales para que un
 * proveedor sin ese dato conserve la composición y oculte solo su bloque.
 */
export type ProviderDocument = {
  _id: ObjectId;
  name: string;
  businessName?: string;
  description: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
  /** Sello de proveedor verificado; no se deriva de `active`. */
  verified?: boolean;
  /** Tres cifras destacadas del hero. */
  stats?: ProviderStat[];
  /** Disponibilidad de agenda; independiente de `active`. */
  acceptingNewAppointments?: boolean;
  /** Tiempo de respuesta habitual mostrado en la card de reserva. */
  responseTime?: string;
  /** Filas de horario de atención. */
  openingHours?: ProviderOpeningHour[];
  /** Nota al pie de los horarios. */
  openingHoursNote?: string;
  /** Redes sociales como enlaces reales del prototipo. */
  socials?: ProviderSocial[];
  /** Información de acceso para la página de dirección. */
  visitInfo?: ProviderVisitDetail[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};
