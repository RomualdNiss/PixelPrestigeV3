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

/** Zéro (page 404) : anneau fermé d'environ 2,75K × 3,75K. Même pliage que la
 *  fenêtre. Pour que l'anneau se referme, les deux montants ont la même longueur
 *  (`side`) et les deux traverses aussi (`span`) : 2 × side + 2 × span = 9K. */
export function shapeZero(k: number): ShapeDef {
  const side = Math.round(2.75 * k);
  const span = (9 * k - 2 * side) / 2;

  return {
    folds: [corner(k, side, true, 0.004), corner(k, side + span, false, 0.006), corner(k, 2 * side + span, true, 0.008)],
    cx: (span + k - 1) / 2,
    cy: (side + k - 1) / 2,
    cz: -LIFT / 2,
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

/** Graphique en barres (tableau de bord) : la bande monte, passe à plat, redescend,
 *  trois fois, de plus en plus haut. Plis nets à 90°. */
export function shapeBars(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const heights = [0.6 * k, 1.0 * k, 1.4 * k];
  const top = 0.8 * k;
  const gap = 0.3 * k;
  const folds: FoldDef[] = [];
  const crease = (at: number, angle: number) => {
    folds.push({ x: mid, y: Math.round(at) - 0.5, ex: 1, ey: 0, len: 0, angle, lift: 0 });
  };
  let start = 0;

  heights.forEach((height, index) => {
    crease(start, Math.PI / 2);
    crease(start + height, -Math.PI / 2);
    crease(start + height + top, -Math.PI / 2);

    if (index < heights.length - 1) {
      crease(start + 2 * height + top, Math.PI / 2);
    }

    start += 2 * height + top + gap;
  });

  return { folds, cx: mid, cy: (3 * top + 2 * gap) / 2, cz: heights[2] / 2 };
}

/** Flèche « ↗ » bicolore : tête en chevron (deux branches à angle droit, pointe
 *  carrée) dans le violet clair, tige et coin de la pointe dans le violet profond.
 *  Pliage, le long de la bande :
 *   1. la bande part du bord de la pointe, traverse le carré de la pointe et longe
 *      la première branche (face profonde : elle restera dessous) ;
 *   2. demi-tour au bout : elle revient par-dessus, face claire visible, jusqu'au
 *      centre de la pointe ;
 *   3. pli à 45° : seconde branche (dessous), demi-tour, retour par-dessus (face claire) ;
 *   4. pli à 22,5° au centre de la pointe : la tige part en diagonale, derrière tout.
 *
 *  Le pli à 45° coupe la couche claire en biseau ; le coin de la pointe laisse donc
 *  voir la première couche, profonde, comme un revers d'origami. Tout est symétrique
 *  par rapport à l'axe de la tige (vérifié par calcul). Les demi-tours tombent entre
 *  deux rangées de tuiles (`arm` entier). Dans le repère de la bande la flèche pointe
 *  vers le bas à gauche ; la pose la retourne d'un demi-tour. */
export function shapeArrow(k: number): ShapeDef {
  const mid = (k - 1) / 2;
  const arm = Math.round(1.375 * k);
  const shaft = 9 * k - mid - 4 * arm;
  const c = Math.cos(Math.PI / 8);
  const s = Math.sin(Math.PI / 8);
  const reach = (shaft + 0.3 * k) * S;

  return {
    folds: [
      // Bout de la première branche : retour par-dessus.
      { x: mid, y: mid + arm, ex: 1, ey: 0, len: 0, angle: Math.PI, lift: LIFT },
      // Centre de la pointe : angle droit vers la seconde branche, deux couches plus bas.
      { x: 0, y: 2 * arm, ex: S, ey: S, len: 0, angle: Math.PI, lift: 3 * LIFT, breath: 0.004 },
      // Bout de la seconde branche : retour par-dessus.
      { x: mid, y: mid + 3 * arm, ex: 1, ey: 0, len: 0, angle: Math.PI, lift: LIFT },
      // Retour au centre de la pointe : départ de la tige, tout au fond.
      { x: mid, y: mid + 4 * arm, ex: c, ey: -s, len: 0, angle: Math.PI, lift: 2 * LIFT, breath: 0.005 },
    ],
    cx: (mid + reach) / 2,
    cy: (mid + reach) / 2,
    cz: -LIFT,
  };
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

/** Ruban déplié qui ondule en S : une bosse, une descente vrillée (demi-torsion : la
 *  moitié du ruban montre l'autre violet), un creux, puis il se redresse. Les angles
 *  +a, -2a | -2a, +a s'annulent (la torsion inverse le sens des deux derniers), donc
 *  le ruban repart à l'horizontale quelle que soit l'amplitude. */
export function shapeWave(k: number, amp = 1): ShapeDef {
  const mid = (k - 1) / 2;
  const bend = (y: number, len: number, factor: number): FoldDef => ({
    x: mid,
    y,
    ex: 1,
    ey: 0,
    len,
    angle: factor * 0.52 * amp,
    lift: 0,
    wave: { amp: factor * 0.2 * amp, speed: 0.8, phase: 0 },
  });

  return {
    folds: [
      bend(0.3 * k, 1.1 * k, 1),
      bend(1.5 * k, 1.7 * k, -2),
      { x: mid, y: 3.4 * k, ex: 1, ey: 0, len: 2.2 * k, angle: Math.PI, lift: 0, twist: true, wave: { amp: 0.3, speed: 0.45, phase: 0.8 } },
      bend(5.8 * k, 1.7 * k, -2),
      bend(7.6 * k, 1.1 * k, 1),
    ],
    cx: mid,
    // Les courbures raccourcissent le ruban du côté de son extrémité libre : le centre
    // réel est en deçà du milieu de la bande. Sans cette correction, un bout dépasse
    // de l'écran et l'autre s'arrête avant le bord.
    cy: (9 * k - 1) / 2 - 0.5 * k * amp,
    cz: -0.5 * k * amp,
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
