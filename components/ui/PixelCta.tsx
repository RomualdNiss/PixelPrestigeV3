import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { TrackedLink } from "@/components/analytics/TrackedLink";
import { cn } from "@/lib/utils";

type PixelCtaProps = {
  href: string;
  children: ReactNode;
  /** Emplacement envoyé à GA4 avec l'événement de clic. */
  location: string;
  variant?: "primary" | "light";
  size?: "md" | "lg";
  className?: string;
};

// Bouton d'appel à l'action « pixel » : ombre dure, remplissage qui monte par
// paliers au survol, flèche qui glisse et petit carré qui parcourt la bordure.
export function PixelCta({ href, children, location, variant = "primary", size = "md", className }: PixelCtaProps) {
  return (
    <TrackedLink
      href={href}
      location={location}
      className={cn("pp-cta", `pp-cta--${variant}`, size === "lg" && "pp-cta--lg", className)}
    >
      <span aria-hidden className="pp-cta__fill" />
      <span aria-hidden className="pp-cta__scan" />
      <span className="pp-cta__label">{children}</span>
      <span aria-hidden className="pp-cta__icon">
        <ArrowUpRight size={size === "lg" ? 18 : 16} strokeWidth={2.4} />
      </span>
    </TrackedLink>
  );
}
