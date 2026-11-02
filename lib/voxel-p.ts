// Géométrie du « P » voxel du hero (héritier de l'icône du logo, un P en blocs).
// Lettre sur une grille 3 × 5, un cube par cellule pleine. Calculée une fois au
// chargement du module : aucune logique au rendu.
//
//   ###   rangée 0 : barre haute        → service « site »
//   # #   rangée 1 : tige + bol droit   → « growth » (tige) / « webapp » (bol)
//   ###   rangée 2 : barre médiane      → « growth » / « webapp »
//   #     rangée 3-4 : tige             → « support »
//   #

export type VoxelGroup = "site" | "webapp" | "growth" | "support";

/** Deux tons « origami » du logo : barre haute + petit carré en clair (#A529FF),
 *  tige + côté droit du bol en profond (#8C00FF). */
export type VoxelTone = "light" | "deep";

export type VoxelFace = "front" | "back" | "left" | "right" | "top" | "bottom";

export type Voxel = {
  key: string;
  /** Position relative au centre de la lettre, en unités de cube. */
  x: number;
  y: number;
  group: VoxelGroup;
  tone: VoxelTone;
  /** Direction d'explosion normalisée (x, y) + profondeur. */
  nx: number;
  ny: number;
  nz: number;
  /** Rotations appliquées à pleine explosion (degrés). */
  rx: number;
  ry: number;
  /** Ordre d'entrée (cascade). */
  order: number;
  /** Faces collées à un cube voisin : masquées au repos (pas de z-fighting). */
  inner: VoxelFace[];
};

const PATTERN = ["###", "# #", "###", "#  ", "#  "];

const GROUPS: Record<string, VoxelGroup> = {
  "0,0": "site",
  "1,0": "site",
  "2,0": "site",
  "0,1": "growth",
  "2,1": "webapp",
  "0,2": "growth",
  "1,2": "webapp",
  "2,2": "webapp",
  "0,3": "support",
  "0,4": "support",
};

// Lecture de public/assets/img/icone.svg (cellules de 40 px) : les formes #A529FF
// couvrent (1,0) (2,0) et (1,2) ; tout le reste est #8C00FF.
const LIGHT_CELLS = new Set(["1,0", "2,0", "1,2"]);

const CENTER_COL = 1;
const CENTER_ROW = 2;

function isFilled(col: number, row: number): boolean {
  return PATTERN[row]?.[col] === "#";
}

function buildVoxels(): Voxel[] {
  const cells: Array<{ col: number; row: number }> = [];

  PATTERN.forEach((line, row) => {
    line.split("").forEach((char, col) => {
      if (char === "#") {
        cells.push({ col, row });
      }
    });
  });

  return cells.map(({ col, row }, index) => {
    const dx = col - CENTER_COL;
    const dy = row - CENTER_ROW;
    const length = Math.hypot(dx, dy) || 1;
    // Pseudo-aléatoire déterministe (identique serveur/client).
    const seed = Math.sin((col + 1) * 12.9898 + (row + 1) * 78.233) * 43758.5453;
    const noise = seed - Math.floor(seed);
    const inner: VoxelFace[] = [];

    if (isFilled(col - 1, row)) inner.push("left");
    if (isFilled(col + 1, row)) inner.push("right");
    if (isFilled(col, row - 1)) inner.push("top");
    if (isFilled(col, row + 1)) inner.push("bottom");

    return {
      key: `${col}-${row}`,
      x: dx,
      y: dy,
      group: GROUPS[`${col},${row}`] ?? "support",
      tone: LIGHT_CELLS.has(`${col},${row}`) ? "light" : "deep",
      nx: Number((dx / length).toFixed(3)),
      ny: Number((dy / length).toFixed(3)),
      nz: Number(((noise - 0.5) * 2).toFixed(3)),
      rx: Math.round((noise - 0.5) * 140),
      ry: Math.round((0.5 - noise) * 180 + dx * 30),
      order: index,
      inner,
    };
  });
}

export const VOXELS: Voxel[] = buildVoxels();

export const VOXEL_FACES: VoxelFace[] = ["front", "back", "left", "right", "top", "bottom"];
