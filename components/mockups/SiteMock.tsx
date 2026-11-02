import { PixelScreen } from "@/components/ui/PixelScreen";

// Illustration générique d'un site vitrine (wireframe), jamais un cas client.
export function SiteMock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <PixelScreen title={title} kind="browser" className="pp-mock pp-mock--site">
      <div className="pp-mock-nav">
        <span className="pp-mock-logo" />
        {lines.map((line) => (
          <span key={line} className="pp-mock-navlink">
            {line}
          </span>
        ))}
      </div>
      <div className="pp-mock-hero">
        <span className="pp-mock-line pp-mock-line--xl" />
        <span className="pp-mock-line pp-mock-line--lg" />
        <span className="pp-mock-line pp-mock-line--sm" />
        <span className="pp-mock-button" />
      </div>
      <div className="pp-mock-cards">
        <span />
        <span />
        <span />
      </div>
    </PixelScreen>
  );
}
