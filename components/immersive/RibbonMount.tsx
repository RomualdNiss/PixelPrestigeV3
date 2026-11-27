"use client";

import { useRibbon } from "@/components/immersive/useRibbon";

// Monte le ruban du parcours sur la home (rien n'est rendu côté React).
export function RibbonMount() {
  useRibbon(true);
  return null;
}
