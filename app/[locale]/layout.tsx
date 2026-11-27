import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PageTransition } from "@/components/layout/PageTransition";
import { PixelCurtain } from "@/components/layout/PixelCurtain";
import { LocaleDocumentSync } from "@/components/layout/LocaleDocumentSync";
import { DeferredExtras } from "@/components/layout/DeferredExtras";
import { AmbientBackdrop } from "@/components/effects/AmbientBackdrop";
import { BackdropMount } from "@/components/immersive/BackdropMount";
import { RibbonAmbient } from "@/components/immersive/RibbonAmbient";
import { getLocaleContent } from "@/content/site-content";
import { getLocaleStaticParams } from "@/lib/i18n";
import { organizationSchema } from "@/lib/seo";
import { resolveLocale } from "@/lib/resolve-locale";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return getLocaleStaticParams();
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const locale = await resolveLocale(params);

  return {
    alternates: {
      languages: {
        fr: "/fr",
        en: "/en",
      },
    },
    other: {
      "x-locale": locale,
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const locale = await resolveLocale(params);
  const { dictionary } = getLocaleContent(locale);

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <AmbientBackdrop />
      {/* Mode immersif : fond « aurore en trame » (toutes les pages) et ruban WebGL
          (home), tous deux derrière le contenu. Vides et sans coût sinon. */}
      <div id="backdrop-host" aria-hidden className="backdrop-host" />
      <div id="ribbon-host" aria-hidden className="ribbon-host" />
      <BackdropMount />
      <RibbonAmbient />
      <LocaleDocumentSync locale={locale} />
      <SiteHeader
        locale={locale}
        nav={dictionary.nav}
        labels={{ ctaContact: dictionary.common.ctaContact, localeSwitch: dictionary.common.localeSwitch }}
      />
      <main className="relative z-10 flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <SiteFooter locale={locale} dictionary={dictionary} />
      <PixelCurtain />
      <DeferredExtras locale={locale} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }} />
    </div>
  );
}

