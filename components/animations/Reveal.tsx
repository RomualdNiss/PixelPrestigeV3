"use client";

import type { CSSProperties, ReactNode } from "react";
import { observeReveal } from "@/lib/reveal-observer";

type RevealProps = {
  children: ReactNode;
  /** Délai en secondes avant l'apparition. */
  delay?: number;
  className?: string;
  /** self : le bloc entier apparaît ; words : les `.pp-word` s'allument en cascade. */
  mode?: "self" | "words";
};

// Apparition au scroll en CSS (cf. `[data-reveal]` dans globals.css). Le HTML
// serveur reste visible ; seul un bloc hors écran est masqué puis révélé.
export function Reveal({ children, delay = 0, className, mode = "self" }: RevealProps) {
  const style = delay ? ({ "--reveal-delay": `${Math.round(delay * 1000)}ms` } as CSSProperties) : undefined;

  return (
    <div ref={observeReveal} data-reveal={mode} className={className} style={style}>
      {children}
    </div>
  );
}
