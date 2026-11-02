"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useFinePointer, useReducedMotion } from "@/lib/hooks/use-media";
import { cn } from "@/lib/utils";

// Bande infinie qui avance seule ET se manipule, sans coût sur le fil principal
// (portage de la DragMarquee de Nexus-Immo).
//
// - L'avance est une ANIMATION CSS de transform (`.pp-marquee-track`) : le
//   compositeur la joue seul. Le contenu est posé trois fois, l'animation glisse
//   d'une copie exactement : la couture est invisible.
// - Souris : à l'appui on fige l'animation à sa position courante, on suit le
//   pointeur, au relâcher une inertie façon iOS, puis l'animation reprend depuis là.
// - Doigt : au premier toucher, la bande devient un défilement natif.
// - Survol / focus clavier : pause. Animations réduites : pas d'avance auto.
const COPIES = 3;
const RESUME_DELAY_MS = 1600;
const DRAG_THRESHOLD_PX = 6;
const DECAY_PER_MS = 0.998;
const VELOCITY_WINDOW_MS = 120;
const IDLE_MS = 160;

type DragMarqueeProps = {
  children: (options: { clone: boolean }) => ReactNode;
  /** Vitesse d'avance automatique, en px/s. */
  speed?: number;
  label?: string;
  className?: string;
};

type MarqueeState = {
  copy: number;
  x: number;
  manual: boolean;
  native: boolean;
  drag: { id: number; startX: number; startTrack: number } | null;
  dragged: boolean;
  hovered: boolean;
  samples: Array<[number, number]>;
  inertia: number;
  resumeTimer: number;
  idleTimer: number;
};

export function DragMarquee({ children, speed = 34, label, className }: DragMarqueeProps) {
  const reducedMotion = useReducedMotion();
  const fine = useFinePointer();
  const autoplay = !reducedMotion;
  const ref = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<MarqueeState>({
    copy: 0,
    x: 0,
    manual: false,
    native: false,
    drag: null,
    dragged: false,
    hovered: false,
    samples: [],
    inertia: 0,
    resumeTimer: 0,
    idleTimer: 0,
  });

  const duration = (s: MarqueeState) => Math.max(1, s.copy / speed);

  const wrap = (s: MarqueeState, x: number) => {
    const c = s.copy;
    if (!c) return x;
    let value = x;
    while (value <= -c) value += c;
    while (value > 0) value -= c;
    return value;
  };

  const apply = (x: number) => {
    const s = stateRef.current;
    s.x = wrap(s, x);
    if (trackRef.current) trackRef.current.style.transform = `translate3d(${s.x}px, 0, 0)`;
  };

  const currentX = () => {
    const track = trackRef.current;
    if (!track) return 0;
    try {
      return new DOMMatrixReadOnly(getComputedStyle(track).transform).m41;
    } catch {
      return stateRef.current.x;
    }
  };

  const freeze = () => {
    const s = stateRef.current;
    const track = trackRef.current;
    if (!track || s.manual) return;
    s.x = wrap(s, currentX());
    s.manual = true;
    track.style.animation = "none";
    track.style.transform = `translate3d(${s.x}px, 0, 0)`;
  };

  const resume = () => {
    const s = stateRef.current;
    const track = trackRef.current;
    if (!track || !s.manual || !autoplay || s.native) return;
    const phase = s.copy ? -s.x / s.copy : 0;
    s.manual = false;
    track.style.transform = "";
    track.style.animation = "none";
    void track.offsetWidth;
    track.style.animation = "";
    track.style.animationDelay = `${-phase * duration(s)}s`;
    if (s.hovered) track.style.animationPlayState = "paused";
  };

  const clearResume = () => {
    const s = stateRef.current;
    if (s.resumeTimer) {
      window.clearTimeout(s.resumeTimer);
      s.resumeTimer = 0;
    }
  };

  const scheduleResume = () => {
    clearResume();
    stateRef.current.resumeTimer = window.setTimeout(resume, RESUME_DELAY_MS);
  };

  const cancelInertia = () => {
    const s = stateRef.current;
    if (s.inertia) {
      cancelAnimationFrame(s.inertia);
      s.inertia = 0;
    }
  };

  const goNative = () => {
    const s = stateRef.current;
    const el = ref.current;
    const track = trackRef.current;
    if (!el || !track || s.native) return;
    cancelInertia();
    clearResume();
    freeze();
    s.native = true;
    track.style.transform = "";
    track.style.animation = "none";
    el.scrollLeft = -s.x + s.copy;
  };

  const onScroll = () => {
    const s = stateRef.current;
    const el = ref.current;
    if (!el) return;

    if (!s.native) {
      // Tab vers une tuile hors champ fait défiler le conteneur : on replie ce
      // décalage dans le transform pour garder la bande synchronisée.
      if (!el.scrollLeft) return;
      cancelInertia();
      freeze();
      apply(s.x - el.scrollLeft);
      el.scrollLeft = 0;
      scheduleResume();
      return;
    }

    window.clearTimeout(s.idleTimer);
    s.idleTimer = window.setTimeout(() => {
      const c = s.copy;
      if (!ref.current || !c) return;
      if (ref.current.scrollLeft < c) ref.current.scrollLeft += c;
      else if (ref.current.scrollLeft >= 2 * c) ref.current.scrollLeft -= c;
    }, IDLE_MS);
  };

  useLayoutEffect(() => {
    const track = trackRef.current;
    const s = stateRef.current;
    if (!track) return undefined;

    const measure = () => {
      s.copy = track.offsetWidth / COPIES;
      track.style.setProperty("--pp-marquee-duration", `${Math.max(1, s.copy / speed)}s`);
    };

    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [speed]);

  useEffect(() => {
    const s = stateRef.current;
    return () => {
      if (s.resumeTimer) window.clearTimeout(s.resumeTimer);
      if (s.inertia) cancelAnimationFrame(s.inertia);
      window.clearTimeout(s.idleTimer);
    };
  }, []);

  const startInertia = (v0: number) => {
    const s = stateRef.current;
    let v = v0;
    if (Math.abs(v) < 0.05) {
      scheduleResume();
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      v *= DECAY_PER_MS ** dt;
      apply(s.x + v * dt);
      if (Math.abs(v) < 0.02) {
        s.inertia = 0;
        scheduleResume();
        return;
      }
      s.inertia = requestAnimationFrame(tick);
    };
    s.inertia = requestAnimationFrame(tick);
  };

  const pushSample = (event: React.PointerEvent) => {
    const s = stateRef.current;
    const now = event.timeStamp;
    s.samples.push([now, event.clientX]);
    while (s.samples.length > 2 && now - s.samples[0][0] > VELOCITY_WINDOW_MS) s.samples.shift();
  };

  const velocity = () => {
    const { samples } = stateRef.current;
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (!first || !last || last[0] - first[0] < 8) return 0;
    return (last[1] - first[1]) / (last[0] - first[0]);
  };

  const onPointerDown = (event: React.PointerEvent) => {
    const s = stateRef.current;
    if (!fine) {
      if (event.pointerType !== "mouse") goNative();
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) return;
    cancelInertia();
    clearResume();
    freeze();
    s.drag = { id: event.pointerId, startX: event.clientX, startTrack: s.x };
    s.dragged = false;
    s.samples = [];
    pushSample(event);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const s = stateRef.current;
    const d = s.drag;
    if (!d || event.pointerId !== d.id) return;
    const dx = event.clientX - d.startX;
    if (!s.dragged) {
      if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
      s.dragged = true;
      try {
        ref.current?.setPointerCapture(d.id);
      } catch {
        /* indisponible */
      }
    }
    pushSample(event);
    apply(d.startTrack + dx);
  };

  const endDrag = (event?: React.PointerEvent) => {
    const s = stateRef.current;
    const d = s.drag;
    if (!d || (event && event.pointerId !== d.id)) return;
    s.drag = null;
    if (!s.dragged) {
      scheduleResume();
      return;
    }
    try {
      ref.current?.releasePointerCapture(d.id);
    } catch {
      /* déjà relâché */
    }
    if (event?.type === "pointerup") {
      const swallow = (e: Event) => {
        e.stopPropagation();
        e.preventDefault();
      };
      ref.current?.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => ref.current?.removeEventListener("click", swallow, { capture: true }), 0);
    }
    startInertia(velocity());
  };

  const onWheel = (event: React.WheelEvent) => {
    const s = stateRef.current;
    if (!fine || s.native) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    cancelInertia();
    freeze();
    apply(s.x - event.deltaX);
    scheduleResume();
  };

  const setPaused = (paused: boolean) => {
    const track = trackRef.current;
    if (track) track.style.animationPlayState = paused ? "paused" : "";
  };

  return (
    <div
      ref={ref}
      role={label ? "region" : undefined}
      aria-label={label}
      onScroll={onScroll}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          stateRef.current.hovered = true;
          setPaused(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          stateRef.current.hovered = false;
          setPaused(false);
        }
        if (stateRef.current.drag) endDrag(event);
      }}
      onWheel={onWheel}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cn(
        "pp-marquee select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        fine ? "cursor-grab overflow-hidden active:cursor-grabbing" : "overflow-x-auto overscroll-x-contain",
        className,
      )}
      style={{ touchAction: fine ? "pan-y" : "pan-x pan-y" }}
    >
      <div ref={trackRef} className={cn("flex w-max", autoplay && "pp-marquee-track")}>
        {Array.from({ length: COPIES }, (_, index) => (
          <div key={index} className="flex shrink-0" aria-hidden={index > 0 ? true : undefined}>
            {children({ clone: index > 0 })}
          </div>
        ))}
      </div>
    </div>
  );
}
