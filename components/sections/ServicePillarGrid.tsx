import type { Dictionary, ServiceId, ServiceItem } from "@/types/content";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import { ConsoleMock } from "@/components/mockups/ConsoleMock";
import { DashboardMock } from "@/components/mockups/DashboardMock";
import { GrowthMock } from "@/components/mockups/GrowthMock";
import { SiteMock } from "@/components/mockups/SiteMock";

type ServicePillarGridProps = {
  services: ServiceItem[];
  mockups: Dictionary["home"]["mockups"];
};

const MOCKS: Record<ServiceId, typeof SiteMock> = {
  site: SiteMock,
  webapp: DashboardMock,
  growth: GrowthMock,
  support: ConsoleMock,
};

// Les 4 services en grandes cartes « piliers » (page Services) : numéro fantôme en
// police pixel, texte en haut, et une interface dessinée en CSS qui émerge du bas
// de la carte (elle remonte au survol). Chaque carte porte l'identifiant du
// service : les chapitres de la home y renvoient (/services#site, etc.).
export function ServicePillarGrid({ services, mockups }: ServicePillarGridProps) {
  return (
    <PauseOffscreen>
      <Stagger className="pp-pillars">
        {services.map((service, index) => {
          const Mock = MOCKS[service.id];

          return (
            <StaggerItem key={service.id} className="h-full">
              <article className="pp-pillar" id={service.id} data-service={service.id}>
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
                  <Mock {...mockups[service.id]} />
                </div>
              </article>
            </StaggerItem>
          );
        })}
      </Stagger>
    </PauseOffscreen>
  );
}
