import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { VOXEL_FACES, VOXELS, type VoxelGroup } from "@/lib/voxel-p";

type VoxelPProps = {
  variant?: "hero" | "mini";
  /** Libellés HUD par groupe de cubes (hero uniquement). */
  labels?: Partial<Record<VoxelGroup, string>>;
  className?: string;
};

const HUD_ORDER: VoxelGroup[] = ["site", "webapp", "growth", "support"];

// Objet signature du hero : le « P » du logo reconstruit en cubes CSS 3D
// (transform-style: preserve-3d, aucune image ni WebGL). Server Component : tout
// le DOM est statique ; l'inclinaison et l'explosion au scroll sont pilotées par
// des variables CSS posées par VoxelStage (cf. app/landing.css, section voxel).
export function VoxelP({ variant = "hero", labels, className }: VoxelPProps) {
  return (
    <div className={cn("voxel", `voxel--${variant}`, className)} aria-hidden>
      <span className="voxel-shadow" />
      <div className="voxel-tilt">
        <div className="voxel-float">
          <div className="voxel-rig">
            {VOXELS.map((voxel) => (
              <div
                key={voxel.key}
                className="voxel-cube"
                data-group={voxel.group}
                data-tone={voxel.tone}
                style={
                  {
                    "--x": voxel.x,
                    "--y": voxel.y,
                    "--nx": voxel.nx,
                    "--ny": voxel.ny,
                    "--nz": voxel.nz,
                    "--rx": voxel.rx,
                    "--ry": voxel.ry,
                    "--d": voxel.order,
                  } as CSSProperties
                }
              >
                <div className="voxel-pop">
                  {VOXEL_FACES.map((face) => (
                    <i
                      key={face}
                      className={cn("voxel-face", `voxel-face--${face}`, voxel.inner.includes(face) && "is-inner")}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {variant === "hero" && labels
        ? HUD_ORDER.map((group) =>
            labels[group] ? (
              <span key={group} className="voxel-hud pixel-label" data-group={group}>
                {labels[group]}
              </span>
            ) : null,
          )
        : null}
    </div>
  );
}
