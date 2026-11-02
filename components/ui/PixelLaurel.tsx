import { cn } from "@/lib/utils";

// Demi-couronne de laurier en pixels : des carrés posés le long d'une courbe
// (tige) avec une « feuille » de 2 × 2 de part et d'autre, tous les deux pas.
// Calculée une fois au chargement du module.
type Square = { x: number; y: number; size: number; opacity: number };

function buildLaurel(): Square[] {
  const squares: Square[] = [];
  const steps = 11;
  // Quadratique de (26, 62) vers (14, 4), contrôle (2, 40) : arc qui s'ouvre.
  const p0 = { x: 26, y: 62 };
  const p1 = { x: 2, y: 38 };
  const p2 = { x: 16, y: 4 };

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x;
    const y = (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y;
    const opacity = 0.55 + t * 0.45;
    squares.push({ x: Math.round(x), y: Math.round(y), size: 3, opacity });

    if (i % 2 === 1 && i < steps) {
      // Normale approximative de la courbe → feuilles des deux côtés.
      const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
      const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
      const length = Math.hypot(dx, dy) || 1;
      const nx = -dy / length;
      const ny = dx / length;
      squares.push({ x: Math.round(x + nx * 6), y: Math.round(y + ny * 6), size: 5, opacity });
      squares.push({ x: Math.round(x - nx * 6), y: Math.round(y - ny * 6 - 1), size: 4, opacity: opacity * 0.8 });
    }
  }

  return squares;
}

// Un seul chemin SVG fait de sous-chemins carrés (au lieu d'un <rect> par carré) :
// 1 nœud DOM par laurier. Deux passes d'opacité suffisent pour le dégradé.
function toPath(squares: Square[]): string {
  return squares
    .map(({ x, y, size }) => `M${x - size / 2} ${y - size / 2}h${size}v${size}h-${size}z`)
    .join("");
}

const SQUARES = buildLaurel();
const PATH_DIM = toPath(SQUARES.filter((square) => square.opacity < 0.78));
const PATH_BRIGHT = toPath(SQUARES.filter((square) => square.opacity >= 0.78));

export function PixelLaurel({ flip = false, className }: { flip?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 36 66"
      className={cn("pp-laurel", className)}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d={PATH_DIM} fill="currentColor" opacity={0.6} shapeRendering="crispEdges" />
      <path d={PATH_BRIGHT} fill="currentColor" shapeRendering="crispEdges" />
    </svg>
  );
}
