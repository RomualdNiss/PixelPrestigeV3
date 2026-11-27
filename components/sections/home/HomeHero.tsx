import Link from "next/link";
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n";
import { localizedPath } from "@/lib/i18n";
import type { Dictionary } from "@/types/content";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { WordReveal } from "@/components/animations/WordReveal";
import { ScrambleText } from "@/components/effects/ScrambleText";
import { VoxelP } from "@/components/effects/VoxelP";
import { VoxelStage } from "@/components/effects/VoxelStage";
import { PixelCta } from "@/components/ui/PixelCta";
import { RibbonMount } from "@/components/immersive/RibbonMount";

type HomeHeroProps = {
  locale: Locale;
  dictionary: Dictionary;
};

// Hero de la home : fond pleine largeur (grille, halos, trame) qui remonte sous le
// header flottant, titre révélé mot à mot (translation seule : le h1 est peint dès
// le premier rendu) et, à droite, l'objet signature — le P voxel en CSS 3D.
// Survoler une puce service allume le groupe de cubes correspondant (CSS :has).
export function HomeHero({ locale, dictionary }: HomeHeroProps) {
  const { hero, heroChips, heroStatus, voxelLabels } = dictionary.home;
  const boot =
    locale === "fr"
      ? { folding: "Pliage du ruban", ready: "Ruban plié — OK" }
      : { folding: "Folding the ribbon", ready: "Ribbon folded — OK" };

  return (
    <section className="pp-hero" id="depart" data-ribbon-zone="p">
      <PauseOffscreen className="pp-hero__field">
        <span aria-hidden className="pp-grid" />
        <span aria-hidden className="pp-halo pp-halo--a" />
        <span aria-hidden className="pp-halo pp-halo--b" />
        <span aria-hidden className="pp-hero__dither" />

        <div className="pp-hero__inner container-wide">
          <div className="pp-hero__copy">
            <p className="pp-kicker eyebrow-badge">
              <span aria-hidden className="pp-live-dot" />
              <ScrambleText text={hero.kicker} />
            </p>

            <WordReveal
              as="h1"
              variant="hero"
              text={hero.title}
              highlight={hero.titleHighlight}
              className="display-1 mt-6 max-w-[13ch]"
            />

            <p className="lead pp-rise-soft mt-6 max-w-xl text-text-muted" style={{ "--enter-delay": "320ms" } as CSSProperties}>
              {hero.subtitle}
            </p>

            <div className="pp-rise mt-9 flex flex-wrap gap-3" style={{ "--enter-delay": "420ms" } as CSSProperties}>
              <PixelCta href={localizedPath(locale, "/contact")} location="home_hero_cta" size="lg">
                {hero.primaryCta}
              </PixelCta>
              <Link href={localizedPath(locale, "/#services")} className="btn-secondary pp-btn-lg">
                {hero.secondaryCta}
              </Link>
            </div>

            <ul className="pp-chips pp-rise mt-9" style={{ "--enter-delay": "520ms" } as CSSProperties}>
              {heroChips.map((chip) => (
                <li key={chip.id}>
                  <Link href={localizedPath(locale, "/services")} data-chip={chip.id} className="pp-chip">
                    <i aria-hidden />
                    {chip.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* En mode immersif, le P voxel CSS est remplacé par le ruban WebGL, accroché
              à ce bloc ; sans WebGL ou sous reduced-motion, le P CSS reste affiché. */}
          <div className="pp-hero__visual" data-ribbon-anchor="p">
            <VoxelStage className="pp-hero__stage">
              <VoxelP labels={voxelLabels} />
            </VoxelStage>
            <p aria-hidden className="im-boot pixel-label" data-folding={boot.folding} data-ready={boot.ready} />
            <RibbonMount />
          </div>
        </div>

        <div className="pp-hero__status container-wide pixel-label">
          <span>{heroStatus.location}</span>
          <span aria-hidden className="pp-hero__status-sep" />
          <span className="hidden items-center gap-2 sm:inline-flex">
            <i aria-hidden className="pp-live-dot" />
            {dictionary.contactPage.responseInfo}
          </span>
          <a href="#services" className="pp-scroll-cue">
            {heroStatus.scroll}
            <i aria-hidden />
          </a>
        </div>
      </PauseOffscreen>
    </section>
  );
}
