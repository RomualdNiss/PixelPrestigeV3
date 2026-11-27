"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/i18n";
import { useIdle } from "@/lib/hooks/use-idle";
import { useMediaQuery, useReducedMotion } from "@/lib/hooks/use-media";

const PixelCursor = dynamic(() => import("@/components/effects/PixelCursor").then((mod) => mod.PixelCursor), {
  ssr: false,
});
const ConsentBanner = dynamic(
  () => import("@/components/analytics/ConsentBanner").then((mod) => mod.ConsentBanner),
  { ssr: false },
);
const SnakeTrigger = dynamic(
  () => import("@/components/immersive/SnakeTrigger").then((mod) => mod.SnakeTrigger),
  { ssr: false },
);

// Éléments non critiques chargés une fois le navigateur inactif, hors du chemin de
// rendu initial : curseur pixel (souris + desktop uniquement), bandeau cookies
// (qui charge GA4 seulement après consentement) et déclencheur de l'easter egg
// Snake (le jeu lui-même n'est téléchargé qu'à son ouverture).
export function DeferredExtras({ locale }: { locale: Locale }) {
  const idle = useIdle();
  const desktopPointer = useMediaQuery("(hover: hover) and (pointer: fine) and (min-width: 768px)");
  const reducedMotion = useReducedMotion();

  if (!idle) {
    return null;
  }

  return (
    <>
      {desktopPointer && !reducedMotion ? <PixelCursor /> : null}
      <ConsentBanner locale={locale} />
      <SnakeTrigger locale={locale} />
    </>
  );
}
