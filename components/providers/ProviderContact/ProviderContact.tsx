import type { ComponentType, SVGProps } from "react";
import ArrowUpRight from "@/components/icons/arrow-up-right";
import Facebook from "@/components/icons/facebook";
import Instagram from "@/components/icons/instagram";
import LinkedIn from "@/components/icons/linkedin";
import Mail from "@/components/icons/mail";
import Phone from "@/components/icons/phone";
import type { ProviderCatalogItem } from "@/lib/service-requests-api";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/** Icono por red conocida; las etiquetas libres usan el enlace genérico. */
const SOCIAL_ICONS: Record<string, IconComponent> = {
  Instagram,
  Facebook,
  LinkedIn,
};

export interface ProviderContactProps {
  provider: ProviderCatalogItem;
}

/**
 * Card "También estamos aquí": teléfono, correo y redes sociales reales del
 * proveedor.
 *
 * Solo se pintan los canales que existen en MongoDB. La card completa se omite
 * cuando no hay ningún canal de contacto; las redes se listan como enlaces con
 * la etiqueta del dato, sin iconos inventados para redes desconocidas.
 */
export default function ProviderContact({ provider }: ProviderContactProps) {
  const channelClasses =
    "flex items-center gap-3 py-3 text-control-sm transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600";
  const socials = provider.socials ?? [];
  const hasContact =
    Boolean(provider.phone) || Boolean(provider.email) || socials.length > 0;

  if (!hasContact) return null;

  return (
    <section className="rounded-card-lg border border-border bg-surface p-5 shadow-card">
      <h2 className="text-nav font-bold text-ink">También estamos aquí</h2>
      <p className="mt-1 text-note text-secondary">
        {provider.businessName ?? provider.name}
      </p>

      {provider.phone || provider.email ? (
        <ul className="mt-4 divide-y divide-border">
          {provider.phone ? (
            <li>
              <a
                href={`tel:${provider.phone.replace(/\s/g, "")}`}
                className={channelClasses}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-primary-600">
                  <Phone aria-hidden="true" className="size-4" />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-note text-secondary">Teléfono</span>
                  <span className="font-bold text-primary-500">
                    {provider.phone}
                  </span>
                </span>
              </a>
            </li>
          ) : null}

          {provider.email ? (
            <li>
              <a href={`mailto:${provider.email}`} className={channelClasses}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-primary-600">
                  <Mail aria-hidden="true" className="size-4" />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-note text-secondary">
                    Correo electrónico
                  </span>
                  <span className="break-words font-bold text-primary-500">
                    {provider.email}
                  </span>
                </span>
              </a>
            </li>
          ) : null}
        </ul>
      ) : null}

      {socials.length > 0 ? (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="text-note text-secondary">Síguenos en redes</span>
          <ul className="flex items-center gap-1">
            {socials.map(({ label, href }) => {
              const Icon = SOCIAL_ICONS[label] ?? ArrowUpRight;

              return (
                <li key={`${label}-${href}`}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="flex size-8 items-center justify-center rounded-full text-secondary transition-colors hover:bg-chip hover:text-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
