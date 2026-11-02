"use client";

import { useId, useState } from "react";
import { useReducedMotion } from "@/lib/hooks/use-media";
import { cn } from "@/lib/utils";

type AutoAdvanceListProps = {
  items: Array<{ title: string; detail: string }>;
  className?: string;
};

// Liste qui avance seule : l'élément actif affiche une barre pixel de 8 segments
// qui se remplit (animation CSS de 5,2 s) ; à la fin de l'animation on passe au
// suivant. Pas de minuterie JS : le survol, le focus et la sortie d'écran mettent
// l'animation en pause (CSS), donc l'avance aussi. Sous reduced motion : pas d'avance.
export function AutoAdvanceList({ items, className }: AutoAdvanceListProps) {
  const [active, setActive] = useState(0);
  const reducedMotion = useReducedMotion();
  const baseId = useId();

  return (
    <div className={cn("pp-autolist", className)}>
      <ul className="pp-autolist__items">
        {items.map((item, index) => {
          const isActive = index === active;

          return (
            <li key={item.title} data-active={isActive ? "true" : undefined}>
              <button
                type="button"
                className="pp-autolist__button"
                aria-expanded={isActive}
                aria-controls={`${baseId}-panel`}
                onClick={() => setActive(index)}
              >
                <span className="pp-autolist__index pixel-label">{String(index + 1).padStart(2, "0")}</span>
                <span className="pp-autolist__title">{item.title}</span>
              </button>
              <span
                aria-hidden
                className="pp-autolist__progress"
                onAnimationEnd={reducedMotion ? undefined : () => setActive((index + 1) % items.length)}
              />
            </li>
          );
        })}
      </ul>

      <div id={`${baseId}-panel`} className="pp-autolist__panel" aria-live="polite">
        {items.map((item, index) => (
          <p key={item.title} data-active={index === active ? "true" : undefined} aria-hidden={index !== active}>
            {item.detail}
          </p>
        ))}
      </div>
    </div>
  );
}
