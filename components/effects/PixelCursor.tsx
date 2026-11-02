"use client";

import { useEffect, useRef } from "react";

// Curseur pixel qui suit la souris avec un léger retard (interpolation rAF).
// Monté uniquement sur pointeur fin, écran ≥ 768 px et sans reduced motion (cf.
// DeferredExtras). Aucune mise à jour d'état React : on écrit le transform
// directement sur le nœud, et la boucle s'arrête dès que le curseur est rattrapé.
export function PixelCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;

    if (!node) {
      return;
    }

    const target = { x: -100, y: -100 };
    const current = { x: -100, y: -100 };
    let frame = 0;

    const tick = () => {
      current.x += (target.x - current.x) * 0.32;
      current.y += (target.y - current.y) * 0.32;
      node.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;

      if (Math.abs(target.x - current.x) > 0.2 || Math.abs(target.y - current.y) > 0.2) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        return;
      }

      target.x = event.clientX - 14;
      target.y = event.clientY - 14;
      node.style.opacity = "1";

      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const handleLeave = () => {
      node.style.opacity = "0";
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handleLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pixel-cursor pointer-events-none fixed left-0 top-0 z-[70] h-7 w-7 rounded-[3px] border opacity-0 transition-opacity duration-200"
    />
  );
}
