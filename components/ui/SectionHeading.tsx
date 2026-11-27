import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  title: string;
  lead?: string;
  align?: "left" | "center";
};

// Titre de section des pages intérieures. Le numéro (01, 02…) est généré en CSS
// par un compteur (cf. `.pg-heading` dans app/pages.css) : aucune prop à passer.
export function SectionHeading({ title, lead, align = "left" }: SectionHeadingProps) {
  return (
    <div className={cn("pg-heading", align === "center" && "pg-heading--center")}>
      <span aria-hidden className="pg-heading__num pixel-label" />
      <h2 className="pg-heading__title">{title}</h2>
      {lead ? <p className="pg-heading__lead">{lead}</p> : null}
    </div>
  );
}
