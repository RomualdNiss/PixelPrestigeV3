import type { CSSProperties } from "react";
import { PixelScreen } from "@/components/ui/PixelScreen";

// Courbe « en escalier » (pixel) et barres qui montent : illustration d'une
// progression de visibilité, sans axe chiffré ni promesse de résultat.
const STEPS = "M0 92 H40 V78 H80 V70 H120 V52 H160 V44 H200 V26 H240 V14 H280";
const BARS = [34, 48, 62, 86];

export function GrowthMock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <PixelScreen title={title} kind="app" className="pp-mock pp-mock--growth">
      <div className="pp-mock-chart">
        <svg viewBox="0 0 280 100" preserveAspectRatio="none" className="pp-mock-chart__svg">
          <path d={`${STEPS} V100 H0 Z`} className="pp-mock-chart__area" />
          <path d={STEPS} className="pp-mock-chart__line" pathLength={1} />
        </svg>
        <div className="pp-mock-bars">
          {BARS.map((height, index) => (
            <div key={height} className="pp-mock-bar" style={{ "--h": `${height}%`, "--i": index } as CSSProperties}>
              <span />
              <em className="pixel-label">{lines[index]}</em>
            </div>
          ))}
        </div>
      </div>
    </PixelScreen>
  );
}
