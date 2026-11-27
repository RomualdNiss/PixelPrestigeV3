import type { CSSProperties } from "react";
import { localizedPath, type Locale } from "@/lib/i18n";
import { siteConfig } from "@/lib/site";
import type { Dictionary, Testimonial } from "@/types/content";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { TrackedLink } from "@/components/analytics/TrackedLink";
import { PixelCta } from "@/components/ui/PixelCta";

type FinalCtaProps = {
  locale: Locale;
  dictionary: Dictionary;
  /** Avis réel dont on cite un extrait dans un widget (texte exact). */
  review?: Testimonial;
};

// Extrait fidèle d'un avis : l'avis entier s'il est court, sinon sa dernière phrase
// (coupée à un espace, jamais au milieu d'un mot).
function reviewExcerpt(quote: string): string {
  if (quote.length <= 140) {
    return quote;
  }

  const sentences = quote.split(/(?<=[.!?])\s+/).filter(Boolean);
  const last = sentences[sentences.length - 1] ?? quote;

  if (last.length <= 140) {
    return last;
  }

  return `${last.slice(0, last.lastIndexOf(" ", 137)).trimEnd()}…`;
}

// Clôture de la home : grand appel à l'action centré, icône du logo en serre-livre
// et, sur grand écran, trois widgets qui flottent autour (console, délai de réponse,
// extrait d'un avis réel).
export function FinalCta({ locale, dictionary, review }: FinalCtaProps) {
  const { home, contactPage } = dictionary;

  return (
    <section className="pp-final pp-section" id="contact-final" data-ribbon-zone="contact">
      <PauseOffscreen className="pp-final__card container-wide">
        <span aria-hidden className="pp-grid" />
        <span aria-hidden className="pp-halo pp-halo--a" />

        <div className="pp-final__widgets" aria-hidden>
          <div className="pp-widget pp-widget--console pp-float" style={{ "--float-delay": "-1s" } as CSSProperties}>
            <p className="pixel-label text-[0.6rem] text-[var(--mock-muted)]">deploy.log</p>
            <p className="mt-2 font-mono text-[0.72rem] text-[var(--mock-text)]">
              &gt; {home.finalWidgets.deploy} <span className="text-[var(--accent)]">{home.finalWidgets.status}</span>
            </p>
          </div>
          <div className="pp-widget pp-widget--chip pp-float" style={{ "--float-delay": "-3s" } as CSSProperties}>
            <i className="pp-live-dot" />
            <span>{contactPage.responseInfo}</span>
          </div>
          {review ? (
            <div className="pp-widget pp-widget--review pp-float" style={{ "--float-delay": "-2s" } as CSSProperties}>
              <p className="pp-rating pp-rating--sm">
                {Array.from({ length: 5 }).map((_, index) => (
                  <i key={index} data-on="true" />
                ))}
              </p>
              <p className="mt-2 text-[0.8rem] leading-snug text-text">&ldquo;{reviewExcerpt(review.quote)}&rdquo;</p>
              <p className="pixel-label mt-2 text-[0.58rem] text-text-muted">
                {review.author} · {home.finalWidgets.review}
              </p>
            </div>
          ) : null}
        </div>

        <div className="pp-final__inner">
          {/* En mode immersif, le ruban se replie en P ici ; sinon l'icône du logo reste affichée. */}
          <div className="pp-final__stage" data-ribbon-anchor="contact">
            {/* eslint-disable-next-line @next/next/no-img-element -- export statique, SVG local */}
            <img src="/assets/img/icone.svg" alt="" width={181} height={200} loading="lazy" className="pp-final__icon pp-float mx-auto" />
          </div>
          <h2 className="display-2 mx-auto mt-8 max-w-[19ch]">{home.finalCtaTitle}</h2>
          <p className="lead mx-auto mt-5 max-w-2xl text-text-muted">{home.finalCtaLead}</p>
          <div className="mt-9 flex flex-col items-center gap-5">
            <PixelCta href={localizedPath(locale, "/contact")} location="home_final_cta" size="lg">
              {home.finalCtaButton}
            </PixelCta>
            <TrackedLink
              href={`mailto:${siteConfig.contact.email}`}
              external
              location="home_final_email"
              className="pixel-label text-[0.7rem] tracking-[0.08em] text-text-muted transition-colors hover:text-text"
            >
              {siteConfig.contact.email}
            </TrackedLink>
          </div>
        </div>
      </PauseOffscreen>
    </section>
  );
}
