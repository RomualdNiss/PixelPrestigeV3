"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

type Controller = { arrive: () => void };

const COVER_S = 0.2;
const REVEAL_S = 0.44;
/** Si la page suivante tarde, le rideau se lève quand même. */
const MAX_HOLD_MS = 3000;

// Transition entre pages : un rideau de gros pixels. Au clic sur un lien interne,
// l'écran se couvre de blocs (ordre aléatoire, léger balayage en diagonale) ; quand
// la nouvelle page est en place, les blocs se dissolvent. Le rideau est un canvas
// minuscule (un pixel = un bloc) agrandi en pixels nets : coût négligeable.
// Le header, le fond animé et le ruban restent en place derrière.
// Désactivé sous prefers-reduced-motion.
export function PixelCurtain() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<Controller | null>(null);
  const firstPath = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let cols = 0;
    let rows = 0;
    let thresholds = new Float32Array(0);
    let tints = new Uint8Array(0);
    let phase: "idle" | "in" | "hold" | "out" = "idle";
    let progress = 0;
    let arrived = false;
    let expected = false;
    let frame = 0;
    let last = 0;
    let holdTimer = 0;
    let background = "#0e0f15";

    const layout = () => {
      cols = window.innerWidth < 768 ? 12 : 26;
      rows = Math.max(6, Math.round((cols * window.innerHeight) / window.innerWidth));
      canvas.width = cols;
      canvas.height = rows;
      thresholds = new Float32Array(cols * rows);
      tints = new Uint8Array(cols * rows);

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const index = y * cols + x;
          // Ordre d'apparition : surtout aléatoire, avec une pente en diagonale.
          thresholds[index] = Math.random() * 0.68 + ((x / cols + y / rows) / 2) * 0.32;
          const dice = Math.random();
          tints[index] = dice < 0.1 ? 1 : dice < 0.16 ? 2 : 0;
        }
      }
    };

    const draw = () => {
      context.clearRect(0, 0, cols, rows);

      for (let index = 0; index < thresholds.length; index++) {
        if (thresholds[index] < progress) {
          context.fillStyle = tints[index] === 1 ? "#a529ff" : tints[index] === 2 ? "#8c00ff" : background;
          context.fillRect(index % cols, Math.floor(index / cols), 1, 1);
        }
      }
    };

    const stop = () => {
      phase = "idle";
      progress = 0;
      delete canvas.dataset.on;
      context.clearRect(0, 0, cols, rows);
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;

      if (phase === "in") {
        progress = Math.min(1, progress + dt / COVER_S);

        if (progress >= 1) {
          phase = arrived ? "out" : "hold";
        }
      } else if (phase === "out") {
        progress = Math.max(0, progress - dt / REVEAL_S);

        if (progress <= 0) {
          stop();
          return;
        }
      }

      draw();

      if (phase === "in" || phase === "out") {
        frame = requestAnimationFrame(tick);
      }
    };

    const run = () => {
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    const show = () => {
      background = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || background;
      canvas.dataset.on = "1";
    };

    const cover = () => {
      if (phase === "in" || phase === "hold") {
        return;
      }

      arrived = false;
      expected = true;
      phase = "in";
      show();
      run();
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        // Navigation annulée ou très lente : on ne laisse pas l'écran couvert.
        if (phase === "in" || phase === "hold") {
          arrived = true;
          phase = "out";
          run();
        }
      }, MAX_HOLD_MS);
    };

    const arrive = () => {
      const late = expected && phase === "idle";
      arrived = true;
      expected = false;
      window.clearTimeout(holdTimer);

      if (late) {
        // Le rideau s'est déjà levé (page très lente à venir) : on ne le rejoue pas.
        return;
      }

      if (phase === "idle") {
        // Navigation sans clic (précédent / suivant) : rideau posé d'un coup, puis levé.
        progress = 1;
        show();
        draw();
      }
      if (phase !== "in") {
        phase = "out";
        run();
      }
    };

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;

      if (!link || link.target === "_blank" || link.hasAttribute("download")) {
        return;
      }

      const url = new URL(link.href, window.location.href);
      const samePage = url.pathname.replace(/\/$/, "") === window.location.pathname.replace(/\/$/, "");

      if (url.origin === window.location.origin && !samePage) {
        cover();
      }
    };

    layout();
    controllerRef.current = { arrive };
    window.addEventListener("resize", layout);
    document.addEventListener("click", onClick, true);

    return () => {
      controllerRef.current = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(holdTimer);
      window.removeEventListener("resize", layout);
      document.removeEventListener("click", onClick, true);
      stop();
    };
  }, []);

  // Avant le premier affichage de la nouvelle page : pas d'aperçu furtif du contenu.
  useLayoutEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }

    controllerRef.current?.arrive();
  }, [pathname]);

  return <canvas ref={canvasRef} aria-hidden className="pixel-curtain" />;
}
