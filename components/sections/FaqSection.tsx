import type { FaqItem } from "@/types/content";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

type FaqSectionProps = {
  title: string;
  lead?: string;
  items: FaqItem[];
  className?: string;
};

// FAQ en accordéon natif (<details>) : aucun JS, utilisable au clavier, et le
// texte des réponses reste dans le HTML (les données structurées FAQ sont émises
// par la page). La première question est ouverte par défaut.
export function FaqSection({ title, lead, items, className }: FaqSectionProps) {
  return (
    <section className={cn("pg-section pg-section--ruled", className)}>
      <div className="container-default">
        <SectionHeading title={title} lead={lead} />
        <div className="pg-faq">
          {items.map((item, index) => (
            <details key={item.question} className="pg-faq__item" open={index === 0}>
              <summary className="pg-faq__question">
                <h3>{item.question}</h3>
                <span aria-hidden className="pg-faq__icon" />
              </summary>
              <p className="pg-faq__answer">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
