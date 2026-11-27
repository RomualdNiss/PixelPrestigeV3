// Le ruban du logo, décrit comme une bande de « pixels » (K tuiles de large, 9K de
// long) et une liste de plis. Aucune position n'est stockée : le vertex shader
// applique les plis à chaque tuile, comme on plie une vraie bande de papier.
//
// Repère de la bande : u = travers (0 … K-1), v = longueur (0 … 9K-1), z = épaisseur.
// Un pli est une rotation de tout ce qui se trouve « au-delà » d'un axe posé sur la
// bande ; à ±π la partie pliée revient à plat, retournée (elle montre l'autre face,
// d'où les deux violets du logo). Avec une longueur de courbure, le pli devient un
// arc ; en mode torsion, la bande vrille autour de son axe.
//
// Règles de composition (cf. shaders.ts) : les plis sont appliqués du plus loin au
// plus proche ; deux zones de courbure ne doivent pas se chevaucher, sauf une torsion
// posée juste après le début d'une courbure qui la contient (cas du ruban de Möbius).

export type FoldDef = {
  /** Un point de l'axe, en coordonnées de bande (centres de tuiles). */
  x: number;
  y: number;
  /** Direction de l'axe (unitaire). La zone « au-delà » est du côté (-ey, ex). */
  ex: number;
  ey: number;
  /** Longueur de la zone de courbure, en tuiles (0 = pli net). */
  len: number;
  /** Angle une fois le pli complètement fermé (radians, signé). */
  angle: number;
  /** Décalage d'épaisseur appliqué quand le pli est à plat (couches superposées). */
  lift: number;
  /** Torsion autour de l'axe longitudinal au lieu d'un pli. */
  twist?: boolean;
  /** Ondulation permanente ajoutée à l'angle. */
  wave?: { amp: number; speed: number; phase: number };
  /** « Respiration » : le pli s'entrouvre légèrement en boucle (fraction de l'angle). */
  breath?: number;
};

export type ShapeDef = {
  folds: FoldDef[];
  /** Centre de la forme pliée, en coordonnées de bande. */
  cx: number;
  cy: number;
  cz: number;
};

const S = Math.SQRT1_2;
const LIFT = 0.58;

/** Longueur de la bande en tuiles pour une largeur K. */
export function ribbonLength(k: number): number {
  return 9 * k;
}

/** Pli à 45° qui fait tourner la bande d'un quart de tour dans son plan et la retourne.
 *  `slash` alterne à chaque pli pour que la bande tourne toujours du même côté. */
function corner(k: number, y: number, slash: boolean, breath = 0): FoldDef {
  return slash
    ? { x: 0, y, ex: S, ey: S, len: 0, angle: -Math.PI, lift: -LIFT, breath }
    : { x: 0, y: y + k - 1, ex: S, ey: -S, len: 0, angle: -Math.PI, lift: -LIFT, breath };
}

/** Bande à plat, sans aucun pli. */
export function shapeFlat(k: number): ShapeDef {
  return { folds: [], cx: (k - 1) / 2, cy: (9 * k - 1) / 2, cz: 0 };
}

/** Le P du logo : tige (3K) → barre haute (2K) → côté droit (2K) → retour (2K).
 *  Tige et côté droit montrent la face profonde (#8C00FF), barre et retour la face
 *  claire (#A529FF), comme sur l'icône. */
export function shapeP(k: number): ShapeDef {
  return {
    folds: [corner(k, 3 * k, true, 0.004), corner(k, 5 * k, false, 0.008), corner(k, 7 * k, true, 0.014)],
    cx: (3 * k - 1) / 2,
    cy: (4 * k - 1) / 2,
    cz: 0,
  };
}

/** Fenêtre : cadre de 3,5K × 3K, ouverture de 1,5K × K (la « vitrine »). */
export function shapeFrame(k: number): ShapeDef {
  return {
    folds: [corner(k, 2 * k, true, 0.003), corner(k, 4.5 * k, false, 0.004), corner(k, 6.5 * k, true, 0.006)],
    cx: (3.5 * k - 1) / 2,
    cy: (3 * k - 1) / 2,
    cz: -LIFT / 2,
  };
}

/** Pile de trois couches : la bande fait deux demi-tours opposés (un S vu de profil). */
export function shapeStack(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const radius = 0.42 * k;
  const turn = Math.PI * radius;
  const plate = (9 * k - 2 * turn) / 3;

  return {
    folds: [
      { x: mid, y: plate - 0.5, ex: 1, ey: 0, len: turn, angle: Math.PI, lift: 0 },
      { x: mid, y: 2 * plate + turn - 0.5, ex: 1, ey: 0, len: turn, angle: -Math.PI, lift: 0 },
    ],
    cx: mid,
    cy: plate / 2 - 0.5,
    cz: 2 * radius,
  };
}

/** Escalier de cinq marches : plis nets à 90°, alternés. */
export function shapeStairs(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const steps = 5;
  const run = 1.05 * k;
  const rise = 0.75 * k;
  const folds: FoldDef[] = [];

  for (let index = 0; index < steps; index++) {
    const base = index * (run + rise);
    folds.push({ x: mid, y: Math.round(base + run) - 0.5, ex: 1, ey: 0, len: 0, angle: Math.PI / 2, lift: 0 });

    if (index < steps - 1) {
      folds.push({ x: mid, y: Math.round(base + run + rise) - 0.5, ex: 1, ey: 0, len: 0, angle: -Math.PI / 2, lift: 0 });
    }
  }

  return { folds, cx: mid, cy: (steps * run) / 2, cz: (steps * rise) / 2 };
}

/** Ruban de Möbius : un tour complet + une demi-torsion répartie sur toute la longueur. */
export function shapeMobius(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const length = 9 * k;

  return {
    folds: [
      { x: mid, y: -0.5, ex: 1, ey: 0, len: length, angle: 2 * Math.PI, lift: 0 },
      { x: mid, y: -0.4, ex: 1, ey: 0, len: length - 0.2, angle: Math.PI, lift: 0, twist: true },
    ],
    cx: mid,
    cy: -0.5,
    cz: length / (2 * Math.PI),
  };
}

/** Frise verticale en quatre segments séparés par une demi-torsion (violets alternés). */
export function shapeTimeline(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const segment = 2.25 * k;

  return {
    folds: [1, 2, 3].map((index) => ({
      x: mid,
      y: index * segment - 0.45 * k - 0.5,
      ex: 1,
      ey: 0,
      len: 0.9 * k,
      angle: Math.PI,
      lift: 0,
      twist: true,
      wave: { amp: 0.12, speed: 0.7, phase: index * 1.9 },
    })),
    cx: mid,
    cy: (9 * k - 1) / 2,
    cz: 0,
  };
}

/** Ruban déplié qui ondule : une bosse, un creux (somme des angles nulle) et une
 *  demi-torsion au milieu (la moitié du ruban montre l'autre violet). */
export function shapeWave(k: number, amp = 1): ShapeDef {
  const mid = (k - 1) / 2;
  const bend = (y: number, sign: number): FoldDef => ({
    x: mid,
    y,
    ex: 1,
    ey: 0,
    len: 1.4 * k,
    angle: sign * 0.2 * amp,
    lift: 0,
    wave: { amp: sign * 0.3 * amp, speed: 0.8, phase: 0 },
  });

  return {
    folds: [
      bend(0.4 * k, 1),
      bend(1.9 * k, -1),
      { x: mid, y: 3.4 * k, ex: 1, ey: 0, len: 2.6 * k, angle: Math.PI, lift: 0, twist: true, wave: { amp: 0.3, speed: 0.45, phase: 0.8 } },
      bend(6.1 * k, -1),
      bend(7.55 * k, 1),
    ],
    cx: mid,
    cy: (9 * k - 1) / 2,
    cz: 0,
  };
}

/** Plages de tuiles (le long de la bande) mises en avant au survol d'une puce service du hero. */
export function chipRange(k: number, chip: string): [number, number] | null {
  switch (chip) {
    case "support":
      return [0, 3.5 * k];
    case "site":
      return [3.5 * k, 5.5 * k];
    case "webapp":
      return [5.5 * k, 7.5 * k];
    case "growth":
      return [7.5 * k, 9 * k];
    default:
      return null;
  }
}

/** Segment de la frise correspondant à l'étape `step` (0 en haut). */
export function timelineRange(k: number, step: number, steps = 4): [number, number] {
  const segment = (9 * k) / steps;
  const index = steps - 1 - step;
  return [index * segment + 0.5 * k, (index + 1) * segment - 0.5 * k];
}
