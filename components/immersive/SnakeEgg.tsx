"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Locale } from "@/lib/i18n";
import styles from "./SnakeEgg.module.css";

type Phase = "ready" | "playing" | "paused" | "over";
type Cell = { x: number; y: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string };
type GameApi = { restart: () => void; togglePause: () => void };

const COPY = {
  fr: {
    label: "Snake — le ruban Pixel Prestige devient un serpent de pixels",
    score: "Score",
    best: "Record",
    pause: "Mettre en pause",
    resume: "Reprendre la partie",
    close: "Quitter le jeu",
    readyTitle: "Le ruban est à toi",
    readyKeys: "Une flèche (ou ZQSD) pour démarrer",
    readyTouch: "Glisse le doigt pour démarrer",
    pausedTitle: "Pause",
    pausedKeys: "P ou Espace pour reprendre",
    pausedTouch: "Touche l'écran pour reprendre",
    overTitle: "Perdu !",
    newBest: "Nouveau record !",
    replay: "Rejouer",
    quit: "Quitter",
    hintKeys: "Flèches / ZQSD · P : pause · Échap : quitter",
    hintTouch: "Glisse pour diriger le ruban",
  },
  en: {
    label: "Snake — the Pixel Prestige ribbon becomes a snake of pixels",
    score: "Score",
    best: "Best",
    pause: "Pause the game",
    resume: "Resume the game",
    close: "Quit the game",
    readyTitle: "The ribbon is yours",
    readyKeys: "Press an arrow (or WASD) to start",
    readyTouch: "Swipe to start",
    pausedTitle: "Paused",
    pausedKeys: "P or Space to resume",
    pausedTouch: "Tap the screen to resume",
    overTitle: "Game over",
    newBest: "New best score!",
    replay: "Play again",
    quit: "Quit",
    hintKeys: "Arrows / WASD · P: pause · Esc: quit",
    hintTouch: "Swipe to steer the ribbon",
  },
} as const;

const BEST_KEY = "pp_snake_best";

const UP: Cell = { x: 0, y: -1 };
const DOWN: Cell = { x: 0, y: 1 };
const LEFT: Cell = { x: -1, y: 0 };
const RIGHT: Cell = { x: 1, y: 0 };

// `event.key` (et non `code`) : ZQSD en AZERTY et WASD en QWERTY tombent sur les
// mêmes touches physiques, sans conflit entre les deux jeux de lettres.
const KEY_DIRS: Record<string, Cell> = {
  arrowup: UP,
  arrowdown: DOWN,
  arrowleft: LEFT,
  arrowright: RIGHT,
  z: UP,
  w: UP,
  s: DOWN,
  q: LEFT,
  a: LEFT,
  d: RIGHT,
};

const START_LENGTH = 4;
// Durée d'un pas (ms) : part de BASE et perd GAIN par point, jusqu'au plancher MIN.
const STEP_BASE = 140;
const STEP_MIN = 64;
const STEP_GAIN = 1.6;
// Après un game over, on ignore brièvement « rejouer » : un geste lancé juste
// avant le choc ne doit pas relancer la partie par accident.
const RESTART_GRACE = 380;
const SWIPE_MIN = 16;

const LIGHT = "#a529ff";
const DEEP = "#8c00ff";
const HEAD = "#c06bff";
const MINT = "#6ff3d0";
const BOARD = "#0c0817";
const BOARD_ALT = "#120b22";
const SHAKE = [
  [3, -2],
  [-3, 2],
  [2, 3],
  [-2, -3],
  [3, 1],
  [-1, -2],
];

const pad = (value: number) => String(value).padStart(3, "0");
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function readBest(): number {
  try {
    const stored = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? "", 10);
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    // Stockage indisponible (navigation privée, quota) : pas de record persistant.
    return 0;
  }
}

function writeBest(value: number) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Idem : le record reste en mémoire le temps de la session.
  }
}

// Easter egg : le ruban du logo devient un serpent de pixels à piloter. Chargé à
// la demande par SnakeTrigger (jamais rendu côté serveur). Tout ce qui change à
// chaque tick vit dans des variables locales de l'effet et est dessiné sur un
// canvas 2D ; l'état React ne porte que l'interface « grossière » (phase, scores).
export function SnakeEgg({ locale, onClose }: { locale: Locale; onClose: () => void }) {
  const t = COPY[locale];
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const apiRef = useRef<GameApi | null>(null);
  // Dernière version de `onClose` sans relancer l'effet du jeu si le parent re-rend.
  const onCloseRef = useRef(onClose);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [record, setRecord] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!root || !stage || !canvas || !ctx) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    root.focus({ preventScroll: true });

    // Damier du plateau pré-rendu une fois par redimensionnement.
    const background = document.createElement("canvas");
    const state = { phase: "ready" as Phase };
    let cols = 0;
    let rows = 0;
    let cell = 0; // côté d'une case, en pixels physiques (entier → cases nettes)
    let snake: Cell[] = [];
    let dir = RIGHT;
    let queue: Cell[] = [];
    let food: Cell | null = null;
    let points = 0;
    let bestAtStart = readBest();
    let particles: Particle[] = [];
    let accumulator = 0;
    let last = performance.now();
    let overAt = 0;
    let shaking = false;
    let frame = 0;

    const enter = (next: Phase) => {
      state.phase = next;
      setPhase(next);
    };

    // --- Mise en page -------------------------------------------------------

    const paintBackground = () => {
      background.width = canvas.width;
      background.height = canvas.height;
      const paint = background.getContext("2d");

      if (!paint) {
        return;
      }

      paint.fillStyle = BOARD;
      paint.fillRect(0, 0, background.width, background.height);
      paint.fillStyle = BOARD_ALT;

      for (let y = 0; y < rows; y += 1) {
        for (let x = y % 2; x < cols; x += 2) {
          paint.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    };

    // Recalcule la taille du canvas. `regrid` autorise à changer le nombre de
    // cases (hors partie) ; en cours de partie on garde la grille et seule la
    // taille des cases s'adapte. Renvoie vrai si la grille a changé.
    const layout = (regrid: boolean) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // 12 px de réserve : bordure + ombre portée du plateau.
      const width = stage.clientWidth - 12;
      const height = stage.clientHeight - 12;

      if (width <= 0 || height <= 0) {
        return false;
      }

      let changed = false;

      if (regrid || !cols) {
        const ideal = width < 520 ? 20 : 28;
        const nextCols = clamp(Math.floor(width / ideal), 10, 32);
        const nextRows = clamp(Math.floor(height / ideal), 10, 32);
        changed = nextCols !== cols || nextRows !== rows;
        cols = nextCols;
        rows = nextRows;
      }

      cell = Math.max(4, Math.floor(Math.min(width / cols, height / rows) * dpr));
      canvas.width = cols * cell;
      canvas.height = rows * cell;

      const cssWidth = canvas.width / dpr;
      const cssHeight = canvas.height / dpr;
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
      // Position entière : un centrage flex/transform tomberait sur un demi-pixel.
      const left = Math.round((stage.clientWidth - cssWidth) / 2);
      const top = Math.round((stage.clientHeight - cssHeight) / 2);
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;
      // Les panneaux (accueil, pause, game over) se calent sur le plateau, pas sur la zone libre.
      stage.style.setProperty("--sn-x", `${left}px`);
      stage.style.setProperty("--sn-y", `${top}px`);
      stage.style.setProperty("--sn-w", `${cssWidth}px`);
      stage.style.setProperty("--sn-h", `${cssHeight}px`);
      particles = [];
      paintBackground();

      return changed;
    };

    // --- Règles -------------------------------------------------------------

    // `fromRow` réserve le haut du plateau : avant le départ, le bandeau
    // d'accueil y est affiché et masquerait le premier pixel à manger.
    const placeFood = (fromRow = 0) => {
      const free: Cell[] = [];

      for (let y = fromRow; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          if (!snake.some((part) => part.x === x && part.y === y)) {
            free.push({ x, y });
          }
        }
      }

      food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    };

    // Pose le serpent au centre, corps aligné derrière la tête selon `heading`.
    const coil = (heading: Cell) => {
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      dir = heading;
      snake = Array.from({ length: START_LENGTH }, (_, index) => ({
        x: cx - heading.x * index,
        y: cy - heading.y * index,
      }));
    };

    // Remet le plateau à zéro (sans toucher à l'état React : appelé aussi au montage).
    const arrange = () => {
      points = 0;
      queue = [];
      particles = [];
      accumulator = 0;
      bestAtStart = readBest();
      coil(RIGHT);
      placeFood(Math.floor(rows / 2) + 1);
    };

    const play = () => {
      accumulator = 0;
      enter("playing");
      // Le bouton « Rejouer » disparaît avec le panneau : on garde le focus dans la modale.
      root.focus({ preventScroll: true });
    };

    const restart = () => {
      layout(true);
      arrange();
      setScore(0);
      setRecord(false);
      play();
    };

    const togglePause = () => {
      if (state.phase === "playing") {
        enter("paused");
      } else if (state.phase === "paused") {
        play();
      }
    };

    const die = (now: number) => {
      overAt = now;
      setRecord(points > bestAtStart);
      enter("over");
    };

    const burst = (at: Cell) => {
      if (reducedMotion.matches) {
        return;
      }

      const colors = [MINT, "#ffffff", LIGHT];

      for (let index = 0; index < 10; index += 1) {
        const angle = (index / 10) * Math.PI * 2 + Math.random() * 0.5;
        const speed = cell * (4 + Math.random() * 5);
        particles.push({
          x: (at.x + 0.5) * cell,
          y: (at.y + 0.5) * cell,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: colors[index % colors.length],
        });
      }
    };

    const step = (now: number) => {
      dir = queue.shift() ?? dir;

      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const eats = food !== null && head.x === food.x && head.y === food.y;
      // La queue libère sa case pendant ce pas, sauf si le serpent grandit.
      const body = eats ? snake : snake.slice(0, -1);

      if (
        head.x < 0 ||
        head.y < 0 ||
        head.x >= cols ||
        head.y >= rows ||
        body.some((part) => part.x === head.x && part.y === head.y)
      ) {
        die(now);
        return;
      }

      snake.unshift(head);

      if (!eats) {
        snake.pop();
        return;
      }

      points += 1;
      setScore(points);

      if (points > bestAtStart) {
        // Enregistré tout de suite : quitter en pleine partie ne perd pas le record.
        writeBest(points);
        setBest(points);
      }

      burst(head);
      placeFood();

      if (!food) {
        // Grille entièrement remplie : il n'y a plus rien à manger.
        die(now);
      }
    };

    // --- Entrées ------------------------------------------------------------

    const steer = (next: Cell) => {
      if (state.phase === "ready") {
        // Premier geste : le serpent part dans la direction demandée.
        coil(next);

        if (food && snake.some((part) => part.x === food?.x && part.y === food?.y)) {
          placeFood();
        }

        play();
        return;
      }

      if (state.phase !== "playing") {
        return;
      }

      // File de deux virages max, validés par rapport au dernier virage prévu :
      // deux touches dans le même pas ne permettent pas de faire demi-tour.
      const previous = queue[queue.length - 1] ?? dir;
      const same = next.x === previous.x && next.y === previous.y;
      const opposite = next.x === -previous.x && next.y === -previous.y;

      if (queue.length < 2 && !same && !opposite) {
        queue.push(next);
      }
    };

    // Espace / Entrée / tap : démarrer, reprendre ou rejouer selon la phase.
    const primary = () => {
      if (state.phase === "ready" || state.phase === "paused") {
        play();
      } else if (state.phase === "over" && performance.now() - overAt > RESTART_GRACE) {
        restart();
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !event.key) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "tab") {
        // Piège à focus (aria-modal) : Tab tourne entre les boutons de la modale.
        const buttons = Array.from(root.querySelectorAll<HTMLElement>("button"));
        const first = buttons[0];
        const lastButton = buttons[buttons.length - 1];
        const active = document.activeElement;
        const leaving = event.shiftKey ? active === first || active === root : active === lastButton;

        if (leaving || !root.contains(active)) {
          event.preventDefault();
          (event.shiftKey ? lastButton : first)?.focus();
        }

        return;
      }

      const heading = KEY_DIRS[key];
      const action = key === " " || key === "enter";

      if (!heading && !action && key !== "escape" && key !== "p") {
        return;
      }

      // Un bouton focalisé garde son activation native (Espace / Entrée).
      if (action && event.target instanceof HTMLButtonElement) {
        return;
      }

      // Ces touches appartiennent au jeu : ni défilement, ni raccourcis du site.
      event.preventDefault();
      event.stopPropagation();

      // Répétition automatique ignorée (notamment la dernière flèche du code
      // secret, encore enfoncée à l'ouverture : elle ne doit pas lancer la partie).
      if (event.repeat) {
        return;
      }

      if (key === "escape") {
        onCloseRef.current();
      } else if (heading) {
        steer(heading);
      } else if (key === "p") {
        togglePause();
      } else {
        primary();
      }
    };

    let swipe: { id: number; x: number; y: number; moved: boolean } | null = null;

    const handlePointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || (event.target instanceof Element && event.target.closest("button"))) {
        return;
      }

      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!swipe || event.pointerId !== swipe.id) {
        return;
      }

      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;

      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) {
        return;
      }

      const horizontal = dx > 0 ? RIGHT : LEFT;
      const vertical = dy > 0 ? DOWN : UP;
      steer(Math.abs(dx) > Math.abs(dy) ? horizontal : vertical);
      // On repart du point courant : deux virages s'enchaînent sans lever le doigt.
      swipe = { ...swipe, x: event.clientX, y: event.clientY, moved: true };
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!swipe || event.pointerId !== swipe.id) {
        return;
      }

      const tapped = !swipe.moved;
      swipe = null;

      if (tapped) {
        primary();
      }
    };

    const handlePointerCancel = () => {
      swipe = null;
    };

    // Onglet masqué ou fenêtre en arrière-plan : la partie se met en pause seule.
    const handleAway = () => {
      if (document.hidden || !document.hasFocus()) {
        if (state.phase === "playing") {
          enter("paused");
        }
      }
    };

    // --- Dessin -------------------------------------------------------------

    // Une case = un « pixel » du ruban : aplat + biseau clair (haut/gauche) et
    // sombre (bas/droite).
    const tile = (x: number, y: number, fill: string, inset: number) => {
      const size = cell - inset * 2;
      const bevel = Math.max(1, Math.round(cell * 0.12));
      const px = x * cell + inset;
      const py = y * cell + inset;

      ctx.fillStyle = fill;
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.fillRect(px, py, size, bevel);
      ctx.fillRect(px, py, bevel, size);
      ctx.fillStyle = "rgba(24, 0, 54, 0.5)";
      ctx.fillRect(px, py + size - bevel, size, bevel);
      ctx.fillRect(px + size - bevel, py, bevel, size);
    };

    const draw = (now: number) => {
      const still = reducedMotion.matches;
      const gap = Math.max(1, Math.round(cell * 0.05));
      const dead = state.phase === "over";
      const sinceOver = now - overAt;

      ctx.drawImage(background, 0, 0);

      if (food) {
        // Clignotement en deux états francs (pas de fondu) ; fixe en reduced motion.
        const lit = still || Math.floor(now / 280) % 2 === 0;
        ctx.globalAlpha = lit ? 1 : 0.6;
        tile(food.x, food.y, MINT, lit ? gap : Math.round(cell * 0.2));
        ctx.globalAlpha = 1;
      }

      const flash = dead && !still && sinceOver < 480 && Math.floor(sinceOver / 80) % 2 === 0;

      for (let index = snake.length - 1; index >= 0; index -= 1) {
        const part = snake[index];
        let fill = index === 0 ? HEAD : index % 2 ? DEEP : LIGHT;

        if (flash) {
          fill = "#ffffff";
        } else if (dead) {
          fill = index % 2 ? "#43345f" : "#57457a";
        }

        tile(part.x, part.y, fill, gap);
      }

      // Deux yeux tournés vers la direction : on lit d'un coup d'œil où est la tête.
      const head = snake[0];

      if (head && !flash) {
        const eye = Math.max(2, Math.round(cell * 0.16));
        const centerX = (head.x + 0.5) * cell + dir.x * cell * 0.14;
        const centerY = (head.y + 0.5) * cell + dir.y * cell * 0.14;
        const side = cell * 0.2;

        ctx.fillStyle = dead ? "#1b1230" : "#140a26";
        ctx.fillRect(Math.round(centerX - dir.y * side - eye / 2), Math.round(centerY + dir.x * side - eye / 2), eye, eye);
        ctx.fillRect(Math.round(centerX + dir.y * side - eye / 2), Math.round(centerY - dir.x * side - eye / 2), eye, eye);
      }

      if (particles.length) {
        const size = Math.max(2, Math.round(cell * 0.24));

        for (const particle of particles) {
          ctx.fillStyle = particle.color;
          // Positions calées sur une grille de la taille du fragment : mouvement saccadé.
          ctx.fillRect(Math.round(particle.x / size) * size, Math.round(particle.y / size) * size, size, size);
        }
      }

      // Secousse brève au choc, écrite sur le canvas (rien sous reduced motion).
      if (dead && !still && sinceOver < 270) {
        const [dx, dy] = SHAKE[Math.floor(sinceOver / 45) % SHAKE.length];
        canvas.style.transform = `translate(${dx}px, ${dy}px)`;
        shaking = true;
      } else if (shaking) {
        canvas.style.transform = "";
        shaking = false;
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);

      // Écart borné : au retour d'un onglet masqué, pas de rattrapage en rafale.
      const delta = Math.min(100, now - last);
      last = now;

      if (!cell) {
        return;
      }

      if (state.phase === "playing") {
        const interval = Math.max(STEP_MIN, STEP_BASE - points * STEP_GAIN);
        accumulator += delta;

        if (accumulator >= interval) {
          accumulator = Math.min(accumulator - interval, interval);
          step(now);
        }
      }

      if (particles.length) {
        const seconds = delta / 1000;

        for (const particle of particles) {
          particle.x += particle.vx * seconds;
          particle.y += particle.vy * seconds;
          particle.life -= seconds / 0.38;
        }

        particles = particles.filter((particle) => particle.life > 0);
      }

      draw(now);
    };

    // --- Branchement --------------------------------------------------------

    const observer = new ResizeObserver(() => {
      // Hors partie, la grille suit la fenêtre (et le serpent est reposé au centre).
      if (layout(state.phase === "ready") && state.phase === "ready") {
        arrange();
      }
    });

    apiRef.current = { restart, togglePause };
    layout(true);
    arrange();
    observer.observe(stage);
    frame = requestAnimationFrame(tick);

    // Capture sur window : le jeu passe avant les autres écouteurs clavier du site.
    window.addEventListener("keydown", handleKey, true);
    window.addEventListener("blur", handleAway);
    document.addEventListener("visibilitychange", handleAway);
    root.addEventListener("pointerdown", handlePointerDown);
    root.addEventListener("pointermove", handlePointerMove);
    root.addEventListener("pointerup", handlePointerUp);
    root.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      apiRef.current = null;
      window.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("blur", handleAway);
      document.removeEventListener("visibilitychange", handleAway);
      root.removeEventListener("pointerdown", handlePointerDown);
      root.removeEventListener("pointermove", handlePointerMove);
      root.removeEventListener("pointerup", handlePointerUp);
      root.removeEventListener("pointercancel", handlePointerCancel);
      document.body.style.overflow = previousOverflow;
      // Le focus revient là où il était avant l'ouverture, sans faire défiler la page.
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  const paused = phase === "paused";

  // Portail sur <body> : l'overlay échappe aux contextes d'empilement / transforms
  // de la page (transition d'entrée) et passe au-dessus de l'en-tête.
  return createPortal(
    <div
      ref={rootRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={t.label}
      tabIndex={-1}
      data-snake-egg={phase}
    >
      <div className={styles.hud}>
        <p className={clsx("pixel-label", styles.title)}>Snake</p>

        <dl className={clsx("pixel-label", styles.scores)}>
          <div>
            <dt>{t.score}</dt>
            <dd>{pad(score)}</dd>
          </div>
          <div>
            <dt>{t.best}</dt>
            <dd className={styles.best}>{pad(best)}</dd>
          </div>
        </dl>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={paused ? t.resume : t.pause}
            onClick={() => apiRef.current?.togglePause()}
          >
            <svg viewBox="0 0 7 7" aria-hidden shapeRendering="crispEdges">
              {paused ? <path d="M1 0h2v1h1v1h1v1h1v1H5v1H4v1H3v1H1z" /> : <path d="M1 0h2v7H1zM4 0h2v7H4z" />}
            </svg>
          </button>
          <button type="button" className={styles.iconButton} aria-label={t.close} onClick={onClose}>
            <svg viewBox="0 0 7 7" aria-hidden shapeRendering="crispEdges">
              <path d="M0 0h2v1h1v1h1V1h1V0h2v2H6v1H5v1h1v1h1v2H5V6H4V5H3v1H2v1H0V5h1V4h1V3H1V2H0z" />
            </svg>
          </button>
        </div>
      </div>

      <div ref={stageRef} className={styles.stage}>
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden />

        {phase === "ready" || paused ? (
          <div className={styles.veil}>
            <div className={clsx("pixel-label", styles.notice)}>
              <p className={styles.noticeTitle}>{paused ? t.pausedTitle : t.readyTitle}</p>
              <p className={styles.keys}>{paused ? t.pausedKeys : t.readyKeys}</p>
              <p className={styles.touch}>{paused ? t.pausedTouch : t.readyTouch}</p>
            </div>
          </div>
        ) : null}

        {phase === "over" ? (
          <div className={clsx(styles.veil, styles.veilOver)}>
            <div className={clsx("pixel-label", styles.panel)}>
              <p className={styles.panelTitle}>{t.overTitle}</p>
              <p className={styles.panelScore}>
                {t.score} <strong>{pad(score)}</strong>
              </p>
              {record ? <p className={styles.record}>{t.newBest}</p> : null}
              <div className={styles.panelActions}>
                <button
                  type="button"
                  className={clsx("pixel-label", styles.button)}
                  autoFocus
                  onClick={() => apiRef.current?.restart()}
                >
                  {t.replay}
                </button>
                <button type="button" className={clsx("pixel-label", styles.button, styles.buttonGhost)} onClick={onClose}>
                  {t.quit}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <p className={clsx("pixel-label", styles.hint)}>
        <span className={styles.keys}>{t.hintKeys}</span>
        <span className={styles.touch}>{t.hintTouch}</span>
      </p>
    </div>,
    document.body,
  );
}
