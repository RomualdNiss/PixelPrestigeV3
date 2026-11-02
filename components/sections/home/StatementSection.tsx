import { Reveal } from "@/components/animations/Reveal";
import { WordReveal } from "@/components/animations/WordReveal";
import { PixelLaurel } from "@/components/ui/PixelLaurel";
import type { Dictionary } from "@/types/content";

// Phrase manifeste, mots allumés en cascade à l'entrée dans l'écran, précédée de
// deux « lauriers » pixel portant des faits vérifiables (aucune récompense inventée).
export function StatementSection({ statement }: { statement: Dictionary["home"]["statement"] }) {
  return (
    <section className="pp-statement pp-section pp-cv">
      <div className="container-default flex flex-col items-center text-center">
        <div className="pp-laurels">
          {statement.laurels.map((laurel) => (
            <p key={laurel} className="pp-laurel-badge">
              <PixelLaurel />
              <span className="pixel-label">{laurel}</span>
              <PixelLaurel flip />
            </p>
          ))}
        </div>

        <Reveal mode="words" className="mt-12">
          <WordReveal
            text={statement.title}
            highlight={statement.highlight}
            breakBeforeHighlight
            className="display-2 mx-auto max-w-[28ch]"
          />
        </Reveal>
      </div>
    </section>
  );
}
