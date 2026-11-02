"use client";

import type { ClientLogo } from "@/types/content";
import { DragMarquee } from "@/components/ui/DragMarquee";
import { observeOffscreen } from "@/lib/offscreen-observer";

// Bandeau « ils nous font confiance » : tuiles claires (contraste garanti quels que
// soient les logos), avance auto en CSS, attrapable à la souris, scroll natif au doigt.
// Chaque copie répète deux fois la liste pour couvrir les écrans larges.
export function LogoMarquee({ logos }: { logos: ClientLogo[] }) {
  const tiles = [...logos, ...logos];

  return (
    <div ref={observeOffscreen} className="pp-marquee-frame">
      <DragMarquee speed={38}>
        {() =>
          tiles.map((logo, index) => (
            <span key={`${logo.src}-${index}`} className="flex items-center px-3 md:px-4">
              <span className="pp-logo-tile">
                {/* Export statique : next/image indisponible (images.unoptimized). */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  width={120}
                  height={36}
                  className="h-8 w-auto select-none md:h-9"
                />
              </span>
            </span>
          ))
        }
      </DragMarquee>
      <span aria-hidden className="pp-marquee-veil pp-marquee-veil--left" />
      <span aria-hidden className="pp-marquee-veil pp-marquee-veil--right" />
    </div>
  );
}
