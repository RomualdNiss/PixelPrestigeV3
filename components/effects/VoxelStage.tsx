"use client";

import { useEffect, useRef, type ReactNode } from "react";

type VoxelStageProps = {
  children: ReactNode;
  className?: string;
  /** Inclinaison maximale suivant la souris (degrés). */
  maxTilt?: number;
};

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

// Pilote le P voxel sans état React : la souris incline la scène (interpolation
// rAF qui s'arrête au repos) et le scroll du hero l'« explose ». Les valeurs sont
// écrites en variables CSS sur ce conteneur (--tilt-x, --tilt-y, --explode) et sur
// la section parente (--hero-p, utilisé pour le léger parallax du texte).
// Désactivé sur écran tactile et sous prefers-reduced-motion : le P reste statique.
export function VoxelStage({ children, className, maxTilt = 9 }: VoxelStageProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;

    // Mode immersif : le P CSS est masqué (le ruban WebGL prend le relais).
    if (document.documentElement.dataset.immersive) {
      return;
    }

    if (!root || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      return;
    }

    const section = root.closest("section") ?? root;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let frame = 0;
    let visible = true;

    const tick = () => {
      frame = 0;
      current.x += (target.x - current.x) * 0.075;
      current.y += (target.y - current.y) * 0.075;
      root.style.setProperty("--tilt-x", `${current.x.toFixed(2)}deg`);
      root.style.setProperty("--tilt-y", `${current.y.toFixed(2)}deg`);

      if (Math.abs(target.x - current.x) > 0.02 || Math.abs(target.y - current.y) > 0.02) {
        frame = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    const handlePointer = (event: PointerEvent) => {
      if (!visible || event.pointerType !== "mouse") {
        return;
      }

      target.y = (event.clientX / window.innerWidth - 0.5) * 2 * maxTilt;
      target.x = -(event.clientY / window.innerHeight - 0.5) * 1.6 * maxTilt;
      schedule();
    };

    let scrollFrame = 0;
    const applyScroll = () => {
      scrollFrame = 0;
      const height = section.offsetHeight || window.innerHeight;
      const progress = Math.min(1, Math.max(0, window.scrollY / (height * 0.8)));
      root.style.setProperty("--explode", easeOutCubic(progress).toFixed(3));
      section.style.setProperty("--hero-p", progress.toFixed(3));
    };

    const handleScroll = () => {
      if (!scrollFrame) {
        scrollFrame = requestAnimationFrame(applyScroll);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });

    observer.observe(section);
    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    applyScroll();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      observer.disconnect();
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [maxTilt]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
