import type { CSSProperties } from "react";
import { PixelScreen } from "@/components/ui/PixelScreen";

// Console de suivi : contrôles qui passent « ok » les uns après les autres, curseur
// qui clignote. Illustration générique de la maintenance.
export function ConsoleMock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <PixelScreen title={title} kind="terminal" className="pp-mock pp-mock--console">
      <div className="pp-mock-console">
        {lines.map((line, index) => (
          <p key={line} className="pp-mock-console__line" style={{ "--i": index } as CSSProperties}>
            <span className="pp-mock-console__prompt">&gt;</span>
            <span className="pp-mock-console__text">{line}</span>
            <span className="pp-mock-console__dots" />
            <span className="pp-mock-console__ok">ok</span>
          </p>
        ))}
        <p className="pp-mock-console__line pp-mock-console__line--caret">
          <span className="pp-mock-console__prompt">&gt;</span>
          <span className="pp-mock-console__caret" />
        </p>
      </div>
    </PixelScreen>
  );
}
