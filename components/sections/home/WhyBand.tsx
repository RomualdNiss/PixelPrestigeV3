import type { Dictionary, FitItem } from "@/types/content";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import { AutoAdvanceList } from "@/components/ui/AutoAdvanceList";

type WhyBandProps = {
  dictionary: Dictionary;
  fitItems: FitItem[];
};

// Bande « spotlight » violette (identique dans les deux thèmes) : à gauche les
// trois différenciateurs numérotés, à droite les situations où nous appeler, en
// liste qui avance seule. Trame dither + grille blanche en matière.
export function WhyBand({ dictionary, fitItems }: WhyBandProps) {
  const { home } = dictionary;

  return (
    <section className="pp-section pp-cv">
      <PauseOffscreen className="pp-band container-wide">
        <span aria-hidden className="pp-band__grid" />
        <span aria-hidden className="pp-band__dither" />

        <div className="pp-band__inner">
          <div>
            <p className="pp-eyebrow pp-eyebrow--light pixel-label">{home.whyLabels.why}</p>
            <h2 className="display-2 mt-5 max-w-[16ch] text-white">{home.differentiatorsTitle}</h2>
            <p className="lead mt-5 max-w-xl text-[#efe3ff]">{home.differentiatorsLead}</p>

            <Stagger className="pp-band__list">
              {home.differentiators.map((item, index) => (
                <StaggerItem key={item.title}>
                  <div className="pp-band__item">
                    <span className="pixel-label">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                      <p className="mt-1.5 text-[0.95rem] leading-relaxed text-[#f4ecff]">{item.detail}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>

          <div className="pp-band__panel">
            <p className="pp-eyebrow pp-eyebrow--light pixel-label">{home.whyLabels.when}</p>
            <h3 className="display-3 mt-5 text-white">{home.fitTitle}</h3>
            <AutoAdvanceList items={fitItems} className="mt-7" />
          </div>
        </div>
      </PauseOffscreen>
    </section>
  );
}
