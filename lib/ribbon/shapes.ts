// Le ruban du logo, décrit comme une bande de « pixels » (K tuiles de large, 9K de
// long) et une liste de plis. Aucune position n'est stockée : le vertex shader
// applique les plis à chaque tuile, comme on plie une vraie bande de papier.
//
// Repère de la bande : u = travers (0 … K-1), v = longueur (0 … 9K-1), z = épaisseur.
// Un pli est une rotation de tout ce qui se trouve « au-delà » d'un axe posé sur la
// bande ; à ±π la partie pliée revient à plat, retournée (elle montre l'autre face,
// d'où les deux violets du logo).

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
};

const S = Math.SQRT1_2;
const LIFT = 0.58;

/** Longueur de la bande en tuiles pour une largeur K. */
export function ribbonLength(k: number): number {
  return 9 * k;
}

/** Bande à plat, sans aucun pli. */
export function shapeFlat(k: number): ShapeDef {
  return { folds: [], cx: (k - 1) / 2, cy: (9 * k - 1) / 2 };
}

/** Le P du logo : tige (3K) → pli → barre haute (2K) → pli → côté droit (2K) → pli → retour (2K).
 *  Trois plis à 45°, chacun retourne la bande : tige et côté droit montrent la face
 *  profonde (#8C00FF), barre et retour la face claire (#A529FF), comme sur l'icône. */
export function shapeP(k: number): ShapeDef {
  return {
    folds: [
      { x: 0, y: 3 * k, ex: S, ey: S, len: 0, angle: -Math.PI, lift: -LIFT, breath: 0.004 },
      { x: 0, y: 6 * k - 1, ex: S, ey: -S, len: 0, angle: -Math.PI, lift: -LIFT, breath: 0.008 },
      { x: 0, y: 7 * k, ex: S, ey: S, len: 0, angle: -Math.PI, lift: -LIFT, breath: 0.014 },
    ],
    cx: (3 * k - 1) / 2,
    cy: (4 * k - 1) / 2,
  };
}

/** Ruban déplié qui ondule : courbures douces animées + une demi-torsion au milieu
 *  (la moitié du ruban montre l'autre violet). */
export function shapeLane(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  // Courbures +a, -a puis -a, +a : une bosse, un creux, et le ruban repart à
  // l'horizontale (la somme des angles est nulle à tout instant).
  const bend = (y: number, sign: number): FoldDef => ({
    x: mid,
    y,
    ex: 1,
    ey: 0,
    len: 1.4 * k,
    angle: sign * 0.2,
    lift: 0,
    wave: { amp: sign * 0.3, speed: 0.8, phase: 0 },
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
  };
}

/** Plages de tuiles (le long de la bande) mises en avant au survol d'une puce service. */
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
