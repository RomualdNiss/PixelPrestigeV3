import type { ServiceItem } from "@/types/content";

type ServiceCardProps = {
  item: ServiceItem;
};

export function ServiceCard({ item }: ServiceCardProps) {
  return (
    <article className="glass-panel pixel-frame h-full rounded-3xl p-6 transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1.5 motion-reduce:transform-none">
      <p className="eyebrow-badge pixel-label text-[0.7rem]">{item.label}</p>
      <h3 className="mt-3 font-display text-2xl font-semibold text-text">{item.title}</h3>
      <p className="mt-3 text-sm text-text-muted">{item.summary}</p>
      <ul className="mt-4 space-y-2 text-sm text-text">
        {item.bullets.map((bullet) => (
          <li key={bullet} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            {bullet}
          </li>
        ))}
      </ul>
    </article>
  );
}

