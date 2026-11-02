"use client";

import { useSyncExternalStore } from "react";

// Passe à `true` une seule fois, quand le navigateur est inactif après le chargement
// (requestIdleCallback, repli setTimeout). Sert à différer le non-critique.
let idle = false;
let scheduled = false;
const listeners = new Set<() => void>();

function markIdle() {
  idle = true;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (!scheduled) {
    scheduled = true;

    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(markIdle, { timeout: 2500 });
    } else {
      window.setTimeout(markIdle, 400);
    }
  }

  return () => {
    listeners.delete(listener);
  };
}

export function useIdle(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => idle,
    () => false,
  );
}
