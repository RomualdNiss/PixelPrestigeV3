"use client";

import { useLayoutEffect } from "react";
import { canRunImmersive } from "@/lib/ribbon/detect";
import { applyTheme, getThemeSnapshot } from "@/lib/theme";

// Filet de sécurité pour le thème et le mode immersif.
//
// En temps normal, deux scripts inline du <head> les posent sur <html> avant le
// premier affichage. Mais quand le navigateur reconstruit tout le document lui-même
// (cas d'une page 404 atteinte depuis une route dynamique), ces scripts ne
// s'exécutent pas : la page sortait alors en sombre et sans ruban, quel que soit
// le réglage du visiteur. On refait donc ici la même chose, avant la peinture et
// avant les effets qui démarrent le fond et le ruban. Sans effet si c'est déjà fait.
export function DocumentBoot() {
  useLayoutEffect(() => {
    const root = document.documentElement;

    applyTheme(getThemeSnapshot());

    if (canRunImmersive()) {
      root.dataset.immersive = "1";
    }
  }, []);

  return null;
}
