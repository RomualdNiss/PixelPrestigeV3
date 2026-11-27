"use client";

import { useEffect } from "react";

// Monte le fond « aurore en trame de pixels » (lib/backdrop) sur toutes les pages,
// dans `#backdrop-host` (layout). Chargé une fois le navigateur inactif ; sans
// `data-immersive` (pas de WebGL2, animations réduites…) rien n'est chargé et le
// fond CSS d'origine reste en place.
export function BackdropMount() {
  useEffect(() => {
    const host = document.getElementById("backdrop-host");

    if (!host || !document.documentElement.dataset.immersive) {
      return;
    }

    let disposed = false;
    let handle: { dispose: () => void } | null = null;

    const boot = () => {
      import("@/lib/backdrop/engine")
        .then(({ createBackdrop }) => {
          if (!disposed) {
            handle = createBackdrop(host);
          }
        })
        .catch(() => {
          // Le fond CSS reste affiché.
        });
    };

    const hasIdle = typeof window.requestIdleCallback === "function";
    const timer = hasIdle ? window.requestIdleCallback(boot, { timeout: 1500 }) : window.setTimeout(boot, 250);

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
