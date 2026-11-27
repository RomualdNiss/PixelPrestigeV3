"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { PAUSE_EVENT } from "@/lib/immersive/scene";
import type { Locale } from "@/lib/i18n";

// Le jeu (canvas + CSS module) n'est téléchargé qu'au déclenchement : ce fichier
// est le seul coût permanent de l'easter egg, il doit rester minuscule.
const SnakeEgg = dynamic(() => import("@/components/immersive/SnakeEgg").then((mod) => mod.SnakeEgg), {
  ssr: false,
});

// Code Konami raccourci : seulement les flèches (↑ ↑ ↓ ↓ ← → ← →), sans « B A ».
const KONAMI = "arrowup,arrowup,arrowdown,arrowdown,arrowleft,arrowright,arrowleft,arrowright";
const KONAMI_LENGTH = 8;
// Les deux endroits où le ruban se plie en « P » (hero et contact final).
const ANCHORS = '[data-ribbon-anchor="p"], [data-ribbon-anchor="contact"]';
const TAP_COUNT = 5;
const TAP_WINDOW = 2000;

// Déclencheur caché du Snake : code Konami au clavier, ou 5 clics/taps rapides sur
// le « P » du ruban. Rien n'est rendu tant que le jeu n'est pas ouvert.
export function SnakeTrigger({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    // Jeu ouvert : il gère lui-même le clavier, on n'écoute plus rien. Le ruban et
    // le fond, masqués par le plein écran, sont mis en pause le temps de la partie.
    if (open) {
      const root = document.documentElement;
      root.dataset.game = "1";
      window.dispatchEvent(new Event(PAUSE_EVENT));

      return () => {
        delete root.dataset.game;
        window.dispatchEvent(new Event(PAUSE_EVENT));
      };
    }

    let keys: string[] = [];
    let taps: number[] = [];

    const handleKey = (event: KeyboardEvent) => {
      const target = event.target;

      // On ne détourne pas la saisie dans un champ (formulaire de contact).
      if (!event.key || (target instanceof Element && target.closest("input, textarea, select, [contenteditable]"))) {
        return;
      }

      keys = [...keys, event.key.toLowerCase()].slice(-KONAMI_LENGTH);

      if (keys.join() === KONAMI) {
        setOpen(true);
      }
    };

    // `pointerup` plutôt que `click` : iOS ne fait pas remonter les clics des
    // éléments non interactifs jusqu'au document, et un défilement tactile se
    // termine par `pointercancel` (donc ne compte pas comme un tap).
    const handleTap = (event: PointerEvent) => {
      const target = event.target;

      if (!event.isPrimary || event.button !== 0 || !(target instanceof Element) || !target.closest(ANCHORS)) {
        taps = [];
        return;
      }

      taps = [...taps.filter((time) => event.timeStamp - time < TAP_WINDOW), event.timeStamp];

      if (taps.length >= TAP_COUNT) {
        setOpen(true);
      }
    };

    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerup", handleTap, { passive: true });

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerup", handleTap);
    };
  }, [open]);

  return open ? <SnakeEgg locale={locale} onClose={close} /> : null;
}
