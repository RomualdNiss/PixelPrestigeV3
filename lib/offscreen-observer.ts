// Met en pause les animations CSS en boucle d'une zone quand elle sort de l'écran :
// l'attribut `data-offscreen` déclenche `animation-play-state: paused` sur toute
// la descendance (cf. app/landing.css). Un seul IntersectionObserver partagé.
let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.removeAttribute("data-offscreen");
          } else {
            entry.target.setAttribute("data-offscreen", "");
          }
        }
      },
      { rootMargin: "120px 0px" },
    );
  }

  return observer;
}

export function observeOffscreen(element: Element | null): (() => void) | undefined {
  if (!element || typeof IntersectionObserver === "undefined") {
    return undefined;
  }

  const io = getObserver();
  io.observe(element);

  return () => io.unobserve(element);
}
