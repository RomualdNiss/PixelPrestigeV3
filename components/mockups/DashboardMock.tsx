import type { CSSProperties } from "react";
import { PixelScreen } from "@/components/ui/PixelScreen";

// Illustration générique d'une application métier : barre latérale, tuiles
// d'indicateurs qui se remplissent et lignes de tableau (aucune donnée réelle).
export function DashboardMock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <PixelScreen title={title} kind="app" className="pp-mock pp-mock--dash">
      <div className="pp-mock-dash">
        <div className="pp-mock-side">
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} className={index === 1 ? "is-active" : undefined} />
          ))}
        </div>
        <div className="pp-mock-main">
          <div className="pp-mock-kpis">
            {lines.map((line, index) => (
              <div key={line} className="pp-mock-kpi" style={{ "--i": index } as CSSProperties}>
                <span className="pp-mock-kpi__label">{line}</span>
                <span className="pp-mock-kpi__bar" />
              </div>
            ))}
          </div>
          <div className="pp-mock-rows">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="pp-mock-row" style={{ "--i": index } as CSSProperties}>
                <i />
                <span />
                <b />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PixelScreen>
  );
}
