// Observateur unique partagé par tous les blocs `data-reveal` (cf. Reveal/Stagger).
//
// Stratégie « jamais caché au premier rendu » :
// - le HTML serveur est toujours visible (aucun opacity:0 dans le SSR, OK sans JS) ;
// - à l'hydratation, un bloc DÉJÀ visible est marqué `data-seen` tout de suite
//   (pas d'animation, pas de flash) ;
// - un bloc hors écran est « armé » (`data-reveal-armed` → masqué hors écran, donc
//   invisible pour l'utilisateur) puis révélé quand il entre dans le viewport.
const initialized = new WeakSet<Element>();
let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const element = entry.target;

          if (!initialized.has(element)) {
            initialized.add(element);

            if (entry.isIntersecting) {
              element.setAttribute("data-seen", "");
              observer?.unobserve(element);
            } else {
              element.setAttribute("data-reveal-armed", "");
            }

            continue;
          }

          // Révélé quand une part suffisante est visible (12 % ou 120 px pour les
          // blocs très hauts).
          const enoughVisible =
            entry.intersectionRatio >= 0.12 || entry.intersectionRect.height >= 120;

          if (entry.isIntersecting && enoughVisible) {
            element.setAttribute("data-seen", "");
            observer?.unobserve(element);
          }
        }
      },
      { threshold: [0, 0.12] },
    );
  }

  return observer;
}

export function observeReveal(element: Element | null): (() => void) | undefined {
  if (!element) {
    return undefined;
  }

  if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.setAttribute("data-seen", "");
    return undefined;
  }

  const io = getObserver();
  io.observe(element);

  return () => io.unobserve(element);
}
