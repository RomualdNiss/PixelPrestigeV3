"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

// Devient vrai après le tout premier montage (persistant entre navigations car le
// layout reste monté). Permet de NE PAS animer le 1er rendu (protège le LCP du hero
// et évite tout flash sans JS) tout en animant les navigations suivantes — sans
// lire de ref ni appeler setState pendant le rendu.
let hasMounted = false;

// Entrée du contenu à chaque navigation client : léger fondu/glissement en CSS
// (`.page-enter`), joué sous le rideau de pixels (cf. PixelCurtain). Sous
// prefers-reduced-motion, la règle globale ramène les durées à ~0.
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const animateOnMount = hasMounted;

  useEffect(() => {
    hasMounted = true;
  }, []);

  return (
    <div key={`page-${pathname}`} className={animateOnMount ? "page-enter" : undefined}>
      {children}
    </div>
  );
}
