import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import type { ProcessStep } from "@/types/content";

type ProcessTimelineProps = {
  items: ProcessStep[];
  stepLabel?: string;
};

// Étapes de la méthode : quatre cartes reliées par un trait de pixels, grand numéro
// en police pixel. Server Component : l'apparition en cascade vient de `Stagger`.
export function ProcessTimeline({ items, stepLabel = "Step" }: ProcessTimelineProps) {
  return (
    <Stagger className="pg-grid pg-grid--4">
      {items.map((item, index) => (
        <StaggerItem key={item.title} className="h-full">
          <article className="pg-card">
            <p className="pg-step__num pixel-label" aria-hidden>
              {String(index + 1).padStart(2, "0")}
            </p>
            <p className="eyebrow-badge pixel-label mt-4 text-[0.62rem]">
              {stepLabel} {index + 1}
            </p>
            <h3 className="pg-card__title">{item.title}</h3>
            <p className="pg-card__text">{item.detail}</p>
          </article>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
