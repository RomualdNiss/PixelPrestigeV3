import {
  shapeArrow,
  shapeBars,
  shapeFlat,
  shapeFrame,
  shapeMobius,
  shapeP,
  shapeTimeline,
  shapeWave,
  shapeZero,
  type ShapeDef,
} from "./shapes";

// Le parcours : une suite d'« arrêts ». Chaque arrêt a une zone de scroll
// (`data-ribbon-zone`), une ancre où le ruban se pose (`data-ribbon-anchor`), une
// forme (liste de plis) et une pose. Le scroll choisit l'arrêt ; la métamorphose
// d'un arrêt au suivant est jouée dans le temps (cf. engine.ts), jamais « à moitié ».

/** Boîte d'ancrage en coordonnées « monde » : origine au centre de l'écran, y vers le haut, en pixels. */
export type AnchorBox = { x: number; y: number; w: number; h: number };

export type Pose = {
  x: number;
  y: number;
  /** Pixels par tuile. */
  scale: number;
  /** Orientation propre de la forme (appliquée dans l'ordre z, y, x). */
  rx: number;
  ry: number;
  rz: number;
  /** Rotation de présentation, dans le repère de l'écran (lacet puis tangage). */
  yaw: number;
  pitch: number;
  /** Part de l'inclinaison souris appliquée à cette pose (0 … 1). */
  tilt: number;
  /** Opacité du ruban (1 = plein, < 1 = en retrait derrière le contenu). */
  alpha: number;
};

export type Stop = {
  /** Identifiant de zone et d'ancre dans le DOM. */
  id: string;
  /** Chapitre affiché dans le HUD. */
  chapter: string;
  shape: ShapeDef;
  pose: (anchor: AnchorBox, vw: number, vh: number) => Pose;
  /** Rotation (lacet, radians) parcourue en traversant la zone au scroll. */
  spin: number;
  /** Rotation continue (radians par seconde). */
  turn: number;
  /** Intensité de l'aurore du fond pour ce chapitre. */
  energy: number;
  /** Nombre d'étapes éclairées une à une en traversant la zone (frise de la méthode). */
  steps?: number;
  /** Dérive au scroll de la page (fond des pages intérieures) : le ruban glisse et pivote. */
  drift?: number;
  /** Joue l'intro (bande à plat qui arrive et se plie) quand cet arrêt est le premier de la page. */
  intro?: boolean;
  /** Balancement gauche-droite (amplitude du lacet, radians) : la forme reste lisible de face. */
  sway?: number;
  /** Sursauts périodiques du ruban (intensité), pour la page 404. */
  glitch?: number;
};

export type Journey = {
  k: number;
  /** Pose de départ de l'intro (bande à plat, hors champ), dérivée du premier arrêt. */
  enter: { shape: ShapeDef; pose: (first: Pose, vh: number) => Pose };
  stops: Stop[];
};

const base = { yaw: 0, pitch: 0, tilt: 1, alpha: 1 };

export function buildJourney(k: number): Journey {
  const fit = (a: AnchorBox, cols: number, rows: number, fill = 0.9) =>
    Math.min((a.w * fill) / (cols * k), (a.h * fill) / (rows * k));

  return {
    k,
    enter: {
      shape: shapeFlat(k),
      pose: (first, vh) => ({ ...first, y: first.y - vh * 1.25, rx: first.rx + 0.75, ry: first.ry - 0.55, rz: 0.22, tilt: 0 }),
    },
    stops: [
      {
        id: "p",
        chapter: "intro",
        shape: shapeP(k),
        pose: (a, _vw, vh) => ({
          ...base,
          x: a.x,
          y: a.y + a.h * 0.03,
          scale: Math.min((a.h * 0.86) / (4 * k), (a.w * 0.66) / (3 * k), (vh * 0.62) / (4 * k)),
          rx: 0.24,
          ry: -0.5,
          rz: 0,
        }),
        spin: 0.5,
        turn: 0,
        energy: 1,
        intro: true,
      },
      {
        id: "lane",
        chapter: "intro",
        shape: shapeWave(k),
        pose: (a, vw) => ({
          ...base,
          x: a.x,
          // Un peu plus bas que le centre du couloir : la crête de la vague reste sous la
          // phrase du manifeste (texte violet sur ruban violet = illisible).
          y: a.y - vw * 0.045,
          // Le ruban ondulé couvre ~89 % de sa longueur à plat : 1,34 × la largeur
          // d'écran le fait dépasser franchement des deux côtés.
          scale: (vw * 1.34) / (9 * k),
          rx: -1.12,
          ry: 0,
          rz: -Math.PI / 2,
          // Peu d'inclinaison à la souris : en pivotant, le ruban montrerait son extrémité.
          tilt: 0.12,
        }),
        spin: 0,
        turn: 0,
        energy: 0.8,
      },
      {
        // Fenêtre : cadrée sur la largeur de la scène, l'ouverture accueille un mini écran HTML.
        id: "site",
        chapter: "site",
        shape: shapeFrame(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: Math.min((a.w * 0.9) / (3.5 * k), (a.h * 0.96) / (3 * k)),
          rx: 0.1,
          ry: -0.24,
          rz: 0,
          tilt: 0.3,
        }),
        spin: 0.22,
        turn: 0,
        energy: 1.05,
      },
      {
        // Graphique en barres (tableau de bord), vu de trois quarts.
        id: "webapp",
        chapter: "webapp",
        shape: shapeBars(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: fit(a, 3.7, 3.0),
          rx: -1.25,
          ry: 0,
          rz: -Math.PI / 2,
          yaw: 0.95,
          pitch: 0.14,
          tilt: 0.6,
        }),
        spin: 0.5,
        turn: 0,
        energy: 1.1,
      },
      {
        // Flèche qui pointe vers le haut à droite : le cap, la progression.
        id: "growth",
        chapter: "growth",
        shape: shapeArrow(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: fit(a, 3.4, 3.4),
          rx: 0.08,
          ry: -0.16,
          // Demi-tour : la pointe passe en haut à droite, avec une branche horizontale
          // et une verticale ; la tige descend en diagonale (l'icône « ↗ » classique).
          rz: Math.PI,
          tilt: 0.6,
        }),
        spin: 0.35,
        turn: 0,
        energy: 1.2,
      },
      {
        // Ruban de Möbius qui tourne sur lui-même.
        id: "support",
        chapter: "support",
        shape: shapeMobius(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: fit(a, 3.9, 3.9),
          rx: 0,
          ry: 0,
          rz: 0,
          yaw: 1.05,
          pitch: 0.34,
          tilt: 0.6,
        }),
        spin: 0.4,
        turn: 0.32,
        energy: 1,
      },
      {
        // Frise verticale : une étape = un segment.
        id: "method",
        chapter: "method",
        shape: shapeTimeline(k),
        pose: (a, _vw, vh) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: Math.min((a.h * 0.94) / (9 * k), (vh * 0.8) / (9 * k), (a.w * 0.8) / k),
          rx: 0.05,
          ry: -0.5,
          rz: 0,
          tilt: 0.45,
        }),
        spin: 0.5,
        turn: 0,
        energy: 0.85,
        steps: 4,
      },
      {
        // Grande vague calme, en retrait derrière les avis.
        id: "proof",
        chapter: "proof",
        shape: shapeWave(k, 1.25),
        pose: (a, vw) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: (vw * 1.62) / (9 * k),
          rx: -0.92,
          ry: 0,
          rz: -Math.PI / 2 + 0.16,
          tilt: 0.25,
          alpha: 0.34,
        }),
        spin: 0,
        turn: 0,
        energy: 0.7,
      },
      {
        id: "contact",
        chapter: "contact",
        shape: shapeP(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: Math.min(a.h / (4 * k), (a.w * 0.8) / (3 * k)),
          rx: 0.1,
          ry: 0.36,
          rz: 0,
        }),
        spin: 0.3,
        turn: 0,
        energy: 1.05,
      },
      {
        // Pages intérieures : la grande vague en retrait, qui glisse et pivote au scroll.
        id: "ambient",
        chapter: "ambient",
        shape: shapeWave(k, 0.9),
        pose: (a, vw) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: (vw * 1.6) / (9 * k),
          rx: -0.95,
          ry: 0,
          rz: -Math.PI / 2 + 0.2,
          tilt: 0.25,
          alpha: 0.3,
        }),
        spin: 0,
        turn: 0,
        energy: 0.85,
        drift: 0.6,
      },
      {
        // Page 404 : le ruban plié en zéro, entre les deux « 4 », se balance (sans jamais
        // se présenter par la tranche, sinon on lirait « 4 | 4 ») et sursaute de temps en temps.
        id: "lost",
        chapter: "lost",
        shape: shapeZero(k),
        pose: (a) => ({
          ...base,
          x: a.x,
          y: a.y,
          scale: Math.min(a.h / (3.75 * k), a.w / (2.75 * k)),
          rx: 0.12,
          ry: 0,
          rz: 0,
          tilt: 0.8,
        }),
        spin: 0,
        turn: 0,
        sway: 0.8,
        energy: 1.25,
        intro: true,
        glitch: 0.5,
      },
    ],
  };
}
