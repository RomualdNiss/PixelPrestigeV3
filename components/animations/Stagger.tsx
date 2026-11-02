"use client";

import type { ReactNode } from "react";
import { observeReveal } from "@/lib/reveal-observer";

type StaggerProps = {
  children: ReactNode;
  className?: string;
};

// Conteneur dont les enfants apparaissent en cascade (délai par nth-child en CSS).
export function Stagger({ children, className }: StaggerProps) {
  return (
    <div ref={observeReveal} data-reveal="stagger" className={className}>
      {children}
    </div>
  );
}

export function StaggerItem({ children, className }: StaggerProps) {
  return <div className={className}>{children}</div>;
}
