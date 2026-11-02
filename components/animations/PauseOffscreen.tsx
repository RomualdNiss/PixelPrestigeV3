"use client";

import type { ReactNode } from "react";
import { observeOffscreen } from "@/lib/offscreen-observer";

type PauseOffscreenProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
};

// Conteneur dont les animations CSS en boucle s'arrêtent hors écran.
export function PauseOffscreen({ children, className, as: Tag = "div" }: PauseOffscreenProps) {
  return (
    <Tag ref={observeOffscreen} className={className}>
      {children}
    </Tag>
  );
}
