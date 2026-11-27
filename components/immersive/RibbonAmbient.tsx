"use client";

import { usePathname } from "next/navigation";
import { useRibbon } from "@/components/immersive/useRibbon";

const HOME = /^\/(?:fr|en)?\/?$/;

// Pages intérieures : le ruban reste présent en fond, sous la forme d'une grande
// vague en retrait qui ondule, glisse et pivote au scroll (arrêt « ambient » de
// lib/ribbon/journey.ts). Sur la home, c'est le parcours complet qui prend le
// relais (RibbonMount dans le hero) : ce composant ne rend alors rien.
export function RibbonAmbient() {
  const pathname = usePathname();
  const inner = !HOME.test(pathname);

  useRibbon(inner);

  return inner ? <div aria-hidden className="im-ambient" data-ribbon-anchor="ambient" /> : null;
}
