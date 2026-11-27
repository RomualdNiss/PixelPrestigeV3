import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { ServiceItem } from "@/types/content";

type ChapterProps = {
  /** Numéro affiché (1 = « 01 »). */
  index: number;
  service: ServiceItem;
  /** Côté de la scène sur grand écran. */
  side: "left" | "right";
  /** Étiquettes pixel posées autour de la forme du ruban. */
  callouts: string[];
  href: string;
  linkLabel: string;
  /** Illustration de repli (maquette CSS), affichée quand le ruban WebGL est absent. */
  mock: ReactNode;
};

// Un chapitre de service. En mode immersif, c'est une scène plein écran collante :
// le texte d'un côté, de l'autre la « scène » (`data-ribbon-anchor`) où le ruban
// vient se replier. Sans WebGL, la scène affiche la maquette CSS et la section
// redevient un bloc normal. Tout le texte est du HTML ordinaire.
export function Chapter({ index, service, side, callouts, href, linkLabel, mock }: ChapterProps) {
  const number = String(index).padStart(2, "0");

  return (
    <section className="im-chapter" data-side={side} data-ribbon-zone={service.id} id={`chapitre-${service.id}`}>
      <div className="im-chapter__sticky">
        <div className="im-chapter__inner container-wide">
          <div className="im-chapter__copy im-reveal">
            <p className="im-chapter__num pixel-label" aria-hidden>
              {number}
            </p>
            <p className="eyebrow-badge pixel-label text-[0.68rem]">{service.label}</p>
            <h2 className="display-2 max-w-[16ch]">{service.title}</h2>
            <p className="lead max-w-xl text-text-muted">{service.summary}</p>
            <ul className="im-chapter__tags">
              {service.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
            <Link href={href} className="im-chapter__link group">
              {linkLabel}
              <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="im-chapter__stage" data-ribbon-anchor={service.id}>
            <div className="im-stage__mock">{mock}</div>

            {service.id === "site" ? (
              // Mini écran logé dans l'ouverture de la fenêtre formée par le ruban.
              <div className="im-screen" aria-hidden>
                <p className="im-screen__bar">
                  <i />
                  <i />
                  <i />
                </p>
                <span className="im-screen__title" />
                <span className="im-screen__line" />
                <span className="im-screen__line im-screen__line--short" />
                <span className="im-screen__cta" />
              </div>
            ) : null}

            <ul className="im-callouts pixel-label" aria-hidden>
              {callouts.map((callout) => (
                <li key={callout}>{callout}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
