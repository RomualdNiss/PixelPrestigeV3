"use client";

import { useEffect } from "react";

// Monte le ruban WebGL sur la home : le moteur est importé à part, une fois le
// navigateur inactif (hors du chemin critique), et dessine dans `#ribbon-host`
// (layout). Rien n'est rendu côté React. Si le contexte WebGL ne peut pas être
// créé, on retire `data-immersive` : le P voxel CSS réapparaît.
export function RibbonMount() {
  useEffect(() => {
    const root = document.documentElement;
    const host = document.getElementById("ribbon-host");

    if (!host || !root.dataset.immersive) {
      return;
    }

    let disposed = false;
    let handle: { dispose: () => void } | null = null;

    const fallback = () => {
      delete root.dataset.immersive;
    };

    const boot = () => {
      import("@/lib/ribbon/engine")
        .then(({ createRibbon }) => {
          if (disposed) {
            return;
          }

          handle = createRibbon(host);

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
  }, []);

  return null;
}
