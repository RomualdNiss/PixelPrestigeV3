import { Stagger, StaggerItem } from "@/components/animations/Stagger";
import type { ProcessStep } from "@/types/content";
import { cn } from "@/lib/utils";

type ProcessTimelineProps = {
  items: ProcessStep[];
  compact?: boolean;
  stepLabel?: string;
};

// Étapes du process en grille décalée. Server Component : l'apparition au scroll
// est assurée par `Stagger` (plus de scrub GSAP).
export function ProcessTimeline({ items, compact = false, stepLabel = "Step" }: ProcessTimelineProps) {
  return (
    <Stagger className="grid gap-4 md:grid-cols-2">
      {items.map((item, index) => (
        <StaggerItem
          key={item.title}
          className={cn(!compact && (index === 1 || index === 3) ? "md:translate-y-8" : "")}
        >
          <article className="pixel-frame h-full rounded-3xl border border-border bg-surface p-6">
            <p className="eyebrow-badge pixel-label text-[0.7rem]">
              {stepLabel} {index + 1}
            </p>
            <h3 className="mt-3 font-display text-2xl font-semibold text-text">{item.title}</h3>
            <p className="mt-3 text-sm text-text-muted">{item.detail}</p>
          </article>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
