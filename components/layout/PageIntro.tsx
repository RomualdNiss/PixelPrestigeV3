import { WordReveal } from "@/components/animations/WordReveal";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

type PageIntroProps = {
  title: string;
  lead: string;
  /** Nom court de la page, affiché en fil d'Ariane pixel au-dessus du titre. */
  eyebrow?: string;
  className?: string;
  contentClassName?: string;
  titleClassName?: string;
  leadClassName?: string;
  useDefaultSpacing?: boolean;
};

// En-tête des pages intérieures : fil d'Ariane en police pixel, grand titre dont
// les mots montent en place (opacité toujours à 1 : le h1 est peint dès le premier
// rendu), chapô et filet de pixels. Le fond animé (aurore + ruban) passe derrière.
export function PageIntro({
  title,
  lead,
  eyebrow,
  className,
  contentClassName,
  titleClassName,
  leadClassName,
  useDefaultSpacing = true,
}: PageIntroProps) {
  return (
    <header className={cn(useDefaultSpacing && "pg-hero", className)}>
      <div className={cn("container-default", contentClassName)}>
        {eyebrow ? (
          <p className="pg-hero__eyebrow pixel-label">
            <i aria-hidden />
            {siteConfig.name}
            <span aria-hidden>/</span>
            <b>{eyebrow}</b>
          </p>
        ) : null}
        <WordReveal as="h1" variant="hero" text={title} className={cn("pg-hero__title", titleClassName)} />
        <p className={cn("pg-hero__lead", leadClassName)}>{lead}</p>
        {useDefaultSpacing ? <span aria-hidden className="pg-hero__rule" /> : null}
      </div>
    </header>
  );
}
