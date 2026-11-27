import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PauseOffscreen } from "@/components/animations/PauseOffscreen";
import { PixelCta } from "@/components/ui/PixelCta";
import { cn } from "@/lib/utils";

type PageActionPanelProps = {
  title: string;
  lead: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  className?: string;
};

// Appel à l'action de fin de page : même bande violette que sur la home (trame +
// grille), titre centré, bouton pixel clair et lien secondaire.
export function PageActionPanel({
  title,
  lead,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  className,
}: PageActionPanelProps) {
  return (
    <section className={cn("pg-section", className)}>
      <div className="container-default">
        <PauseOffscreen className="pp-band pg-cta">
          <span aria-hidden className="pp-band__grid" />
          <span aria-hidden className="pp-band__dither" />
          <h2 className="pg-cta__title">{title}</h2>
          <p className="pg-cta__lead">{lead}</p>
          <div className="pg-cta__actions">
            <PixelCta href={primaryHref} location="page_cta_primary" variant="light" size="lg">
              {primaryLabel}
            </PixelCta>
            {secondaryLabel && secondaryHref ? (
              <Link href={secondaryHref} className="pg-cta__secondary group">
                {secondaryLabel}
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            ) : null}
          </div>
        </PauseOffscreen>
      </div>
    </section>
  );
}
