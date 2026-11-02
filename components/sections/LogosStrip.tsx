import type { ClientLogo } from "@/types/content";
import { LogoMarquee } from "@/components/sections/LogoMarquee";
import { PixelLaurel } from "@/components/ui/PixelLaurel";

type LogosStripProps = {
  title: string;
  logos: ClientLogo[];
};

export function LogosStrip({ title, logos }: LogosStripProps) {
  if (logos.length === 0) {
    return null;
  }

  return (
    <section className="pp-logos pp-cv pp-cv--short" aria-label={title}>
      <div className="space-y-8">
        <p className="container-default flex items-center justify-center gap-3 text-brand">
          <PixelLaurel className="h-7 w-4" />
          <span className="pixel-label text-[0.68rem] tracking-[0.14em] text-text-muted">{title}</span>
          <PixelLaurel flip className="h-7 w-4" />
        </p>

        <LogoMarquee logos={logos} />

        {/* Équivalent accessible (les logos défilants sont décoratifs / dupliqués). */}
        <ul className="sr-only">
          {logos.map((logo) => (
            <li key={logo.src}>{logo.name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
