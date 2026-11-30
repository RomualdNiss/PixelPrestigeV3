"use client";

import { useEffect } from "react";
import { rememberNoGl } from "@/lib/ribbon/detect";

// Démarre le ruban WebGL (lib/ribbon) dans `#ribbon-host` (layout) tant que
// `enabled` est vrai. Le moteur est importé à part, une fois le navigateur
// inactif, donc hors du chemin critique. Il lit lui-même les ancres présentes
// dans la page (`data-ribbon-anchor`). Si le contexte WebGL ne peut pas être
// créé, on retire `data-immersive` : la page retombe sur sa version CSS.
export function useRibbon(enabled: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    const host = document.getElementById("ribbon-host");

    if (!enabled || !host || !root.dataset.immersive) {
      return;
    }

    let disposed = false;
    let handle: { dispose: () => void } | null = null;

    const fallback = () => {
      delete root.dataset.immersive;
      rememberNoGl();
    };

    const boot = () => {
      import("@/lib/ribbon/engine")
        .then(({ createRibbon }) => {
          if (disposed) {
            return;
          }

          handle = createRibbon(host, fallback);

          if (!handle) {
            fallback();
          }
        })
        .catch(fallback);
    };

    const hasIdle = typeof window.requestIdleCallback === "function";
    const timer = hasIdle ? window.requestIdleCallback(boot, { timeout: 1200 }) : window.setTimeout(boot, 200);

    return () => {
      disposed = true;

      if (hasIdle) {
        window.cancelIdleCallback(timer);
      } else {
        window.clearTimeout(timer);
      }

      handle?.dispose();
    };
  }, [enabled]);
}
