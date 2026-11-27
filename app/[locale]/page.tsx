import type { Metadata } from "next";
import { getLocaleContent } from "@/content/site-content";
import { getLocaleStaticParams } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/resolve-locale";
import { HomeHero } from "@/components/sections/home/HomeHero";
import { LogosStrip } from "@/components/sections/LogosStrip";
import { StatementSection } from "@/components/sections/home/StatementSection";
import { Chapter } from "@/components/immersive/Chapter";
import { JourneyHud } from "@/components/immersive/JourneyHud";
import { MethodChapter } from "@/components/immersive/MethodChapter";
import { ConsoleMock } from "@/components/mockups/ConsoleMock";
import { DashboardMock } from "@/components/mockups/DashboardMock";
import { GrowthMock } from "@/components/mockups/GrowthMock";
import { SiteMock } from "@/components/mockups/SiteMock";
import { WhyBand } from "@/components/sections/home/WhyBand";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { FinalCta } from "@/components/sections/home/FinalCta";
import { StickyCta } from "@/components/layout/StickyCta";
import { localizedPath } from "@/lib/i18n";
import type { ServiceId } from "@/types/content";

const MOCKS: Record<ServiceId, typeof SiteMock> = {
  site: SiteMock,
  webapp: DashboardMock,
  growth: GrowthMock,
  support: ConsoleMock,
};

type PageProps = {
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return getLocaleStaticParams();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { dictionary } = getLocaleContent(locale);
  const seo = dictionary.home.seo;

  return buildMetadata({
    locale,
    title: seo?.title ?? dictionary.home.hero.title,
    description: seo?.description ?? dictionary.home.hero.subtitle,
    path: `/${locale}`,
    absoluteTitle: Boolean(seo?.title),
    keywords: seo?.keywords,
    openGraphTitle: seo?.openGraphTitle,
    openGraphDescription: seo?.openGraphDescription,
    twitterTitle: seo?.twitterTitle,
    twitterDescription: seo?.twitterDescription,
    image: seo?.image,
  });
}

export default async function LocaleHomePage({ params }: PageProps) {
  const locale = await resolveLocale(params);
  const localeContent = getLocaleContent(locale);

  const { dictionary, services, process, fitItems, testimonials, clientLogos } = localeContent;
  const { home } = dictionary;
  const { journey } = home;
  const hudItems = [
    { id: "intro", label: journey.chapters.intro, href: "#depart" },
    ...services.map((service) => ({
      id: service.id,
      label: journey.chapters[service.id],
      href: `#chapitre-${service.id}`,
    })),
    { id: "method", label: journey.chapters.method, href: "#process" },
    { id: "proof", label: journey.chapters.proof, href: "#avis" },
    { id: "contact", label: journey.chapters.contact, href: "#contact-final" },
  ];

  return (
    <>
      <HomeHero locale={locale} dictionary={dictionary} />
      <LogosStrip title={home.logosTitle} logos={clientLogos} />
      {/* Manifeste : le ruban déplié ondule dans le couloir (hauteur nulle hors mode immersif). */}
      <div data-ribbon-zone="lane">
        <StatementSection statement={home.statement} />
        <div aria-hidden className="im-lane" data-ribbon-anchor="lane" />
      </div>

      {/* Un chapitre par service : le ruban y prend une forme différente. */}
      <div id="services">
        {services.map((service, index) => {
          const Mock = MOCKS[service.id];

          return (
            <Chapter
              key={service.id}
              index={index + 1}
              service={service}
              side={index % 2 === 0 ? "right" : "left"}
              callouts={journey.callouts[service.id]}
              href={`${localizedPath(locale, "/services")}#${service.id}`}
              linkLabel={journey.more}
              mock={<Mock {...home.mockups[service.id]} />}
            />
          );
        })}
      </div>

      <MethodChapter
        number={String(services.length + 1).padStart(2, "0")}
        eyebrow={journey.chapters.method}
        title={home.processTitle}
        lead={home.processLead}
        steps={process}
      />

      {/* Preuves : le ruban passe en grande vague calme derrière les cartes. */}
      <div className="im-proof" id="avis" data-ribbon-zone="proof">
        <div aria-hidden className="im-proof__anchor" data-ribbon-anchor="proof" />
        <TestimonialsSection title={home.testimonialsTitle} lead={home.testimonialsLead} testimonials={testimonials} />
        <WhyBand dictionary={dictionary} fitItems={fitItems} />
      </div>
      <FinalCta
        locale={locale}
        dictionary={dictionary}
        review={testimonials.find((item) => item.author === "Wirton")}
      />
      <StickyCta
        href={localizedPath(locale, "/contact")}
        title={home.stickyCta.title}
        body={dictionary.contactPage.responseInfo}
        cta={home.stickyCta.cta}
        close={home.stickyCta.close}
      />
      <JourneyHud label={journey.nav} items={hudItems} />
    </>
  );
}

