type JourneyHudProps = {
  label: string;
  items: Array<{ id: string; label: string; href: string }>;
};

// HUD du parcours : rail de chapitres (grand écran) + barre de progression en
// segments (tous écrans). Rendu serveur, sans état : le moteur du ruban marque le
// lien du chapitre en cours (`data-active`, `aria-current`) et écrit l'avancement
// dans `--journey`. Affiché uniquement en mode immersif (cf. app/immersive.css).
export function JourneyHud({ label, items }: JourneyHudProps) {
  return (
    <div className="im-hud" data-journey-hud>
      <nav className="im-hud__nav" aria-label={label}>
        <ol className="im-hud__rail">
          {items.map((item, index) => (
            <li key={item.id}>
              <a href={item.href} className="im-hud__link" data-hud={item.id}>
                <span className="im-hud__text pixel-label">
                  <b>{String(index).padStart(2, "0")}</b>
                  {item.label}
                </span>
                <i aria-hidden />
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <span aria-hidden className="im-hud__bar" />
    </div>
  );
}
