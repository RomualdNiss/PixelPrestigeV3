"use client";

import Link, { type LinkProps } from "next/link";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type MagneticButtonProps = LinkProps & {
  className?: string;
  children: ReactNode;
};

// Lien qui suit légèrement le curseur (souris uniquement). Le rectangle est mesuré
// une fois à l'entrée du pointeur, pas à chaque mouvement.
export function MagneticButton({ href, className, children, ...props }: MagneticButtonProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const rectRef = useRef<DOMRect | null>(null);

  const handleEnter = () => {
    if (ref.current && window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
      rectRef.current = ref.current.getBoundingClientRect();
    }
  };

  const handleMove = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = rectRef.current;

    if (!rect || !ref.current) {
      return;
    }

    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    ref.current.style.translate = `${x * 0.14}px ${y * 0.14}px`;
  };

  const handleLeave = () => {
    rectRef.current = null;

    if (ref.current) {
      ref.current.style.translate = "";
    }
  };

  return (
    <Link
      {...props}
      href={href}
      ref={ref}
      className={cn("transition-[translate] duration-150", className)}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </Link>
  );
}
