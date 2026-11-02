import type { CaseStudy } from "@/types/content";

type CaseStudyCardProps = {
  item: CaseStudy;
};

export function CaseStudyCard({ item }: CaseStudyCardProps) {
  return (
    <article className="group pixel-frame rounded-3xl border border-border bg-surface p-6 transition-[transform,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1.5 hover:border-brand/60 motion-reduce:transform-none">
      <p className="pixel-label text-[0.7rem] text-text-muted">{item.domain}</p>
      <h3 className="mt-2 font-display text-2xl font-semibold text-text">{item.title}</h3>
      <p className="mt-3 text-sm text-text-muted">{item.challenge}</p>
      <p className="mt-4 text-sm font-medium text-text">{item.impact}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {item.stack.map((tag) => (
          <span key={tag} className="rounded-[3px] border border-border px-3 py-1 text-xs text-text-muted">
            {tag}
          </span>
        ))}
      </div>
    </article>
  );
}

