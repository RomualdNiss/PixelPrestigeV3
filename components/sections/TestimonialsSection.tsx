import type { Testimonial } from "@/types/content";
import { Reveal } from "@/components/animations/Reveal";

type TestimonialsSectionProps = {
  title: string;
  lead?: string;
  testimonials: Testimonial[];
};

// Note en 5 carrés pixel (au lieu d'étoiles).
function Rating({ value }: { value: number }) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <div className="pp-rating" role="img" aria-label={`${rounded}/5`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <i key={index} data-on={index < rounded ? "true" : undefined} />
      ))}
    </div>
  );
}

// Avis clients réels (Google), affichés en entier, jamais traduits ni réécrits.
export function TestimonialsSection({ title, lead, testimonials }: TestimonialsSectionProps) {
  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section className="pp-testimonials pp-section pp-cv">
      <div className="container-wide">
        <div className="pp-section-head">
          <p className="pp-eyebrow pixel-label">Google</p>
          <h2 className="display-2 max-w-[18ch]">{title}</h2>
          {lead ? <p className="lead max-w-2xl text-text-muted">{lead}</p> : null}
        </div>

        <div className="pp-testimonials__grid">
          {testimonials.map((item, index) => (
            <Reveal key={`${item.author}-${index}`} delay={index * 0.08}>
              <figure className="pp-quote pixel-frame">
                {typeof item.rating === "number" ? <Rating value={item.rating} /> : null}
                <blockquote className="pp-quote__text">&ldquo;{item.quote}&rdquo;</blockquote>
                <figcaption className="pp-quote__author">
                  <span aria-hidden className="pp-quote__avatar pixel-label">
                    {item.author.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-base font-semibold text-text">{item.author}</span>
                    {item.role ? <span className="block text-sm text-text-muted">{item.role}</span> : null}
                    {item.source ? (
                      <span className="pixel-label mt-1 block text-[0.62rem] text-text-muted">
                        {item.sourceUrl ? (
                          <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="hover:text-text">
                            {item.source}
                          </a>
                        ) : (
                          item.source
                        )}
                      </span>
                    ) : null}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
