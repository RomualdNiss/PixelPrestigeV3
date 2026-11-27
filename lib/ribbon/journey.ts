import { shapeFlat, shapeLane, shapeP, type ShapeDef } from "./shapes";

// Le parcours : une suite d'« arrêts ». Chaque arrêt accroche le ruban à un élément
// du DOM (`data-ribbon-anchor`), lui donne une forme (liste de plis) et une pose.
// Entre deux arrêts, le scroll déplie la forme de départ puis replie la suivante.

/** Boîte d'ancrage en coordonnées « monde » : origine au centre de l'écran, y vers le haut, en pixels. */
export type AnchorBox = { x: number; y: number; w: number; h: number };

export type Pose = {
  x: number;
  y: number;
  /** Pixels par tuile. */
  scale: number;
  rx: number;
  ry: number;
  rz: number;
  /** Part de l'inclinaison souris appliquée à cette pose (0 … 1). */
  tilt: number;
};

export type Stop = {
  id: string;
  shape: ShapeDef;
  pose: (anchor: AnchorBox, vw: number, vh: number) => Pose;
  /** Position de l'ancre dans l'écran (0 = haut, 1 = bas) quand la forme est entièrement formée. */
  at: number;
  /** Distance de scroll (en hauteurs d'écran) pendant laquelle la forme reste intacte. */
  hold: number;
  /** En quittant cet arrêt : part de la transition consacrée à déplier sa forme. */
  unfoldEnd: number;
};

export type Journey = {
  k: number;
  /** Pose de départ de l'intro (bande à plat, hors champ), dérivée du premier arrêt. */
  enter: { shape: ShapeDef; pose: (first: Pose, vh: number) => Pose };
  stops: Stop[];
};

export function buildJourney(k: number): Journey {
  return {
    k,
    enter: {
      shape: shapeFlat(k),
      pose: (first, vh) => ({
        ...first,
        y: first.y - vh * 1.25,
        rx: first.rx + 0.75,
        ry: first.ry - 0.55,
        rz: 0.22,
        tilt: 0,
      }),
    },
    stops: [
      {
        id: "p",
        shape: shapeP(k),
        pose: (a, _vw, vh) => ({
          x: a.x,
          y: a.y + a.h * 0.03,
          scale: Math.min((a.h * 0.86) / (4 * k), (a.w * 0.66) / (3 * k), (vh * 0.62) / (4 * k)),
          rx: 0.24,
          ry: -0.5,
          rz: 0,
          tilt: 1,
        }),
        at: 0.5,
        hold: 0.07,
        unfoldEnd: 0.74,
      },
      {
        id: "lane",
        shape: shapeLane(k),
        pose: (a, vw) => ({
          x: a.x,
          y: a.y,
          scale: (vw * 1.16) / (9 * k),
          rx: -1.12,
          ry: 0,
          rz: -Math.PI / 2,
          tilt: 0.35,
        }),
        at: 0.9,
        hold: 0.2,
        unfoldEnd: 0.5,
      },
    ],
  };
}
