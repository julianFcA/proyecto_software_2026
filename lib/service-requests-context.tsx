"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

import {
  fetchProviders,
  fetchServiceRequests,
  fetchServices,
  isAbortError,
  ServiceRequestsApiError,
  type ProviderCatalogItem,
  type ServiceCatalogItem,
  type ServiceRequestDto,
} from "@/lib/service-requests-api";
import {
  countServiceRequests,
  findNextServiceAppointment,
  type NextAppointmentView,
} from "@/lib/service-request-summary";

/** Datos de solicitudes compartidos por el shell y las páginas privadas. */
export interface ServiceRequestsSummary {
  /** Solicitudes reales del usuario autenticado (`GET /api/service-requests`). */
  requests: readonly ServiceRequestDto[];
  /** `true` mientras se consulta la API (también al cambiar de ruta). */
  loading: boolean;
  /** Error de la última consulta; `null` si la API respondió. */
  error: string | null;
  /** Volver a consultar la API. */
  reload: () => void;
  /** `pending + confirmed`; `null` mientras carga o si falló la consulta. */
  activeCount: number | null;
  /** Próxima cita confirmada futura, ya con los nombres del catálogo. */
  nextAppointment: NextAppointmentView | null;
}

const ServiceRequestsContext = createContext<ServiceRequestsSummary | null>(
  null
);

function toErrorMessage(cause: unknown): string {
  if (cause instanceof ServiceRequestsApiError) return cause.message;

  return "No pudimos cargar tus solicitudes. Inténtalo de nuevo.";
}

/**
 * Fuente única de solicitudes para el área privada.
 *
 * Consulta `GET /api/service-requests` una vez por ruta (la sesión HTTP-only
 * identifica al propietario) y resuelve el nombre del servicio y del proveedor
 * de la próxima cita con `GET /api/services` y
 * `GET /api/providers?serviceId=`. Así el Aside, las KPI del Dashboard y los
 * bloques de Mis Mascotas comparten los mismos datos sin repetir peticiones y
 * sin duplicar lógica entre componentes.
 *
 * No hay estado global de terceros ni acceso a MongoDB desde el navegador: el
 * servidor sigue siendo la única vía de lectura.
 */
export default function ServiceRequestsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [requests, setRequests] = useState<ServiceRequestDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [providersByService, setProvidersByService] = useState<
    Record<string, ProviderCatalogItem[]>
  >({});
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  /* La clave identifica la consulta vigente (ruta + reintento): mientras no
     haya respuesta para ella, el resumen está cargando. Así el efecto no
     necesita escribir estado de forma síncrona al empezar. */
  const requestKey = `${pathname}#${attempt}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    const load = async () => {
      try {
        const [requestList, serviceList] = await Promise.all([
          fetchServiceRequests(controller.signal),
          fetchServices(controller.signal),
        ]);

        const next = findNextServiceAppointment(requestList);
        const providerList = next
          ? await fetchProviders(next.serviceId, controller.signal)
          : [];

        if (!mounted || controller.signal.aborted) return;

        setRequests(requestList);
        setServices(serviceList);
        setProvidersByService(
          next ? { [next.serviceId]: providerList } : {}
        );
        setError(null);
      } catch (cause) {
        if (!mounted || controller.signal.aborted || isAbortError(cause)) {
          return;
        }

        setError(toErrorMessage(cause));
      } finally {
        if (mounted && !controller.signal.aborted) setLoadedKey(requestKey);
      }
    };

    void load();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [pathname, attempt, requestKey]);

  const reload = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  const value = useMemo<ServiceRequestsSummary>(() => {
    const counts = countServiceRequests(requests);
    const next = findNextServiceAppointment(requests);
    const servicesById = new Map(
      services.map((service) => [service.id, service])
    );
    const providersById = new Map<string, ProviderCatalogItem>();

    for (const providers of Object.values(providersByService)) {
      for (const provider of providers) {
        providersById.set(provider.id, provider);
      }
        }

    const nextAppointment: NextAppointmentView | null = next
      ? {
          request: next,
          serviceName: servicesById.get(next.serviceId)?.name ?? null,
          providerName: (() => {
            const provider = providersById.get(next.providerId);

            return provider
              ? (provider.businessName ?? provider.name)
              : null;
          })(),
        }
      : null;

    return {
      requests,
      loading,
      error,
      reload,
      activeCount: error ? null : counts.active,
      nextAppointment,
    };
  }, [requests, services, providersByService, loading, error, reload]);

  return (
    <ServiceRequestsContext.Provider value={value}>
      {children}
    </ServiceRequestsContext.Provider>
  );
}

/**
 * Datos de solicitudes del área privada. Debe usarse dentro de
 * `ServiceRequestsProvider` (`app/(app)/layout.tsx`).
 */
export function useServiceRequests(): ServiceRequestsSummary {
  const value = useContext(ServiceRequestsContext);

  if (!value) {
    throw new Error(
      "useServiceRequests debe usarse dentro de ServiceRequestsProvider."
    );
  }

  return value;
}
