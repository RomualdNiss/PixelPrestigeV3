import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PixelScreenProps = {
  title: string;
  kind?: "browser" | "app" | "terminal";
  children: ReactNode;
  className?: string;
};

// Cadre d'écran « pixel » pour les mockups dessinés en CSS : bordure nette,
// barre de titre avec trois carrés (marque, marque 2, accent) et crochets d'angle.
// Palette figée (identique dans les deux thèmes) : c'est une illustration.
export function PixelScreen({ title, kind = "app", children, className }: PixelScreenProps) {
  return (
    <div aria-hidden className={cn("pp-screen", `pp-screen--${kind}`, className)}>
      <div className="pp-screen__bar">
        <span className="pp-screen__dots">
          <i />
          <i />
          <i />
        </span>
        {kind === "browser" ? (
          <span className="pp-screen__url">{title}</span>
        ) : (
          <span className="pp-screen__title pixel-label">{title}</span>
        )}
      </div>
      <div className="pp-screen__body">{children}</div>
    </div>
  );
}
