import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { localizedPath } from "@/lib/i18n";
import type { Dictionary } from "@/types/content";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ScrambleText } from "@/components/effects/ScrambleText";

type HeroSectionProps = {
  locale: Locale;
  dictionary: Dictionary;
};

// Hero de la home. Server Component : plus de WebGL, le visuel de droite est un
// halo CSS statique + l'icône voxel du logo (en attendant l'objet signature CSS 3D).
export function HeroSection({ locale, dictionary }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden pb-16 pt-20 md:pb-24 md:pt-24 lg:min-h-[calc(100dvh-var(--header-height))]">
      <span aria-hidden className="glow-dot glow-a -left-28 top-6" />
      <span aria-hidden className="glow-dot glow-b -right-24 bottom-8" />

      <div
        aria-hidden
        className="hero-placeholder pointer-events-none absolute right-[4%] top-[53%] z-0 hidden h-[420px] w-[420px] -translate-y-1/2 items-center justify-center lg:flex xl:right-[8%] xl:h-[500px] xl:w-[500px]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
        <img src="/assets/img/icone.svg" alt="" width={181} height={200} className="hero-placeholder__icon h-auto w-[46%]" />
      </div>

      <div className="container-default relative z-20 min-h-[560px] lg:flex lg:min-h-[calc(100dvh-var(--header-height)-12rem)] lg:items-center">
        <div className="max-w-2xl py-14 md:py-20 lg:py-0">
          <p className="eyebrow-badge text-xs uppercase tracking-[0.22em]">
            <ScrambleText text={dictionary.home.hero.kicker} />
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-5xl font-semibold leading-[1.02] text-text md:text-6xl lg:text-7xl">
            {dictionary.home.hero.title}
          </h1>
          <p className="mt-5 max-w-xl text-base text-text-muted md:text-lg">{dictionary.home.hero.subtitle}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <MagneticButton href={localizedPath(locale, "/contact")} className="btn-primary">
              {dictionary.home.hero.primaryCta}
              <ArrowUpRight size={16} />
            </MagneticButton>
            <Link href={localizedPath(locale, "/#services")} className="btn-secondary">
              {dictionary.home.hero.secondaryCta}
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap items-center gap-2">
            {dictionary.home.trustLine.map((item) => (
              <li key={item} className="eyebrow-badge pixel-label text-[0.7rem]">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
