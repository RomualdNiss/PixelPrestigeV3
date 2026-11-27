import type { Metadata } from "next";
import { getLocaleContent } from "@/content/site-content";
import { getLocaleStaticParams } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { resolveLocale } from "@/lib/resolve-locale";
import { HomeHero } from "@/components/sections/home/HomeHero";
import { LogosStrip } from "@/components/sections/LogosStrip";
import { StatementSection } from "@/components/sections/home/StatementSection";
import { ServicePillars } from "@/components/sections/home/ServicePillars";
import { ProcessStory } from "@/components/sections/home/ProcessStory";
import { WhyBand } from "@/components/sections/home/WhyBand";
import { TestimonialsSection } from "@/components/sections/TestimonialsSection";
import { FinalCta } from "@/components/sections/home/FinalCta";
import { StickyCta } from "@/components/layout/StickyCta";
import { localizedPath } from "@/lib/i18n";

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

  return (
    <>
      <HomeHero locale={locale} dictionary={dictionary} />
      <LogosStrip title={home.logosTitle} logos={clientLogos} />
      <StatementSection statement={home.statement} />
      {/* Couloir où le ruban déplié ondule (hauteur nulle hors mode immersif). */}
      <div aria-hidden className="im-lane" data-ribbon-anchor="lane" />
      <ServicePillars locale={locale} dictionary={dictionary} services={services} />
      <ProcessStory title={home.processTitle} lead={home.processLead} steps={process} monitor={home.processMonitor} />
      <WhyBand dictionary={dictionary} fitItems={fitItems} />
      <TestimonialsSection title={home.testimonialsTitle} lead={home.testimonialsLead} testimonials={testimonials} />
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
    </>
  );
}

