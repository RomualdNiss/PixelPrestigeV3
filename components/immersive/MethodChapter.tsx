import type { ProcessStep } from "@/types/content";

type MethodChapterProps = {
  number: string;
  eyebrow: string;
  title: string;
  lead: string;
  steps: ProcessStep[];
};

// Chapitre « méthode ». En mode immersif : scène collante, le ruban devient une
// frise verticale en quatre segments et le moteur écrit l'étape en cours dans
// `data-step` (le scroll fait avancer d'une étape à l'autre, cf. lib/ribbon/engine).
// Sans WebGL : simple liste, toutes les étapes lisibles.
export function MethodChapter({ number, eyebrow, title, lead, steps }: MethodChapterProps) {
  return (
    <section className="im-method" data-ribbon-zone="method" id="process" data-step="0">
      <div className="im-method__sticky">
        <div className="im-method__inner container-wide">
          <div className="im-method__stage" data-ribbon-anchor="method" aria-hidden />

          <div className="im-method__copy">
            <div className="im-reveal">
              <p className="im-chapter__num pixel-label" aria-hidden>
                {number}
              </p>
              <p className="eyebrow-badge pixel-label text-[0.68rem]">{eyebrow}</p>
              <h2 className="display-3 max-w-[24ch]">{title}</h2>
              <p className="max-w-xl text-text-muted">{lead}</p>
            </div>

            <ol className="im-steps">
              {steps.map((step, index) => (
                <li key={step.title} className="im-step" data-index={index}>
                  <span className="im-step__num pixel-label" aria-hidden>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="im-step__title">{step.title}</h3>
                    <p className="im-step__detail">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
