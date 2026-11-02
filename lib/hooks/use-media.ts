"use client";

import { useSyncExternalStore } from "react";

// Media queries lues via useSyncExternalStore : pas de setState dans un effet
// (lint React Compiler) et pas d'écart d'hydratation (le serveur rend toujours
// la valeur de repli, le client se resynchronise juste après).
function subscribe(query: string) {
  return (onChange: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  };
}

const subscribers = new Map<string, (onChange: () => void) => () => void>();

function getSubscriber(query: string) {
  let subscriber = subscribers.get(query);

  if (!subscriber) {
    subscriber = subscribe(query);
    subscribers.set(query, subscriber);
  }

  return subscriber;
}

export function useMediaQuery(query: string, serverFallback = false): boolean {
  return useSyncExternalStore(
    getSubscriber(query),
    () => window.matchMedia(query).matches,
    () => serverFallback,
  );
}

export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

export function useFinePointer(): boolean {
  return useMediaQuery("(hover: hover) and (pointer: fine)");
}

export function useMinWidth(px: number): boolean {
  return useMediaQuery(`(min-width: ${px}px)`);
}
