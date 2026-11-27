import type { DetailCardItem } from "@/types/content";
import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

type DetailCardsSectionProps = {
  title: string;
  lead?: string;
  items: DetailCardItem[];
  columns?: 2 | 3;
  className?: string;
};

// Section « titre + grille de cartes » des pages intérieures. Cartes pixel
// numérotées, qui apparaissent en cascade à l'entrée dans l'écran.
export function DetailCardsSection({ title, lead, items, columns = 2, className }: DetailCardsSectionProps) {
  return (
    <section className={cn("pg-section pg-section--ruled", className)}>
      <div className="container-default">
        <SectionHeading title={title} lead={lead} />
        <Stagger className={cn("pg-grid", columns === 3 && "pg-grid--3")}>
          {items.map((item, index) => (
            <StaggerItem key={item.title} className="h-full">
              <article className="pg-card">
                <div className="pg-card__top">
                  {item.eyebrow ? <p className="eyebrow-badge pixel-label text-[0.62rem]">{item.eyebrow}</p> : null}
                  <span aria-hidden className="pg-card__num pixel-label">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="pg-card__title">{item.title}</h3>
                <p className="pg-card__text">{item.detail}</p>
                {item.bullets?.length ? (
                  <ul className="pg-list">
                    {item.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
