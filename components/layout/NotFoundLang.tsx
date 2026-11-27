"use client";

import { useLayoutEffect } from "react";

// Langue de la page 404, d'après l'adresse demandée (/en/… → anglais). Double le
// script inline de app/not-found.tsx, qui ne s'exécute pas quand la page est
// reconstruite côté navigateur.
export function NotFoundLang() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const english = /^\/en(\/|$)/.test(window.location.pathname);

    if (english) {
      root.dataset.nfLang = "en";
      root.lang = "en";
    }

    return () => {
      delete root.dataset.nfLang;
    };
  }, []);

  return null;
}
