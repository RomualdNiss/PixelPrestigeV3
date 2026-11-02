import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { localizedPath, type Locale } from "@/lib/i18n";
import type { Dictionary, ServiceId, ServiceItem } from "@/types/content";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import { ConsoleMock } from "@/components/mockups/ConsoleMock";
import { DashboardMock } from "@/components/mockups/DashboardMock";
import { GrowthMock } from "@/components/mockups/GrowthMock";
import { SiteMock } from "@/components/mockups/SiteMock";

type ServicePillarsProps = {
  locale: Locale;
  dictionary: Dictionary;
  services: ServiceItem[];
};

const MOCKS: Record<ServiceId, typeof SiteMock> = {
  site: SiteMock,
  webapp: DashboardMock,
  growth: GrowthMock,
  support: ConsoleMock,
};

// Les 4 services en grandes cartes « piliers » : numéro fantôme en police pixel,
// texte en haut, et une interface dessinée en CSS qui émerge du bas de la carte
// (elle remonte au survol). Les boucles d'animation s'arrêtent hors écran.
export function ServicePillars({ locale, dictionary, services }: ServicePillarsProps) {
  const { home, common } = dictionary;

  return (
    <section id="services" className="pp-pillars-section pp-section pp-cv pp-cv--tall">
      <div className="container-wide">
        <div className="pp-section-head">
          <p className="pp-eyebrow pixel-label">Services</p>
          <h2 className="display-2 max-w-[22ch]">{home.servicesTitle}</h2>
          <p className="lead max-w-2xl text-text-muted">{home.servicesLead}</p>
        </div>

        <PauseOffscreen>
          <Stagger className="pp-pillars">
            {services.map((service, index) => {
              const Mock = MOCKS[service.id];

              return (
                <StaggerItem key={service.id} className="h-full">
                  <article className="pp-pillar" data-service={service.id}>
                    <span aria-hidden className="pp-ghost pixel-label">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="pp-pillar__copy">
                      <p className="eyebrow-badge pixel-label text-[0.68rem]">{service.label}</p>
                      <h3 className="display-3 mt-4">{service.title}</h3>
                      <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-text-muted">{service.summary}</p>
                      <ul className="pp-pillar__tags">
                        {service.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pp-pillar__screen">
                      <Mock {...home.mockups[service.id]} />
                    </div>
                  </article>
                </StaggerItem>
              );
            })}
          </Stagger>
        </PauseOffscreen>

        <div className="mt-10 flex justify-center">
          <Link href={localizedPath(locale, "/services")} className="btn-secondary group">
            {common.ctaProject}
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
