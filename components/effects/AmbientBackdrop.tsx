// Ambiance de fond globale, 100 % CSS (aucun JS, aucun `filter: blur()`) :
// deux halos en radial-gradient + une trame de points, sur UNE seule couche fixe.
// Placée en z-index -1 dans le wrapper `isolate` du layout, elle peint au-dessus
// du fond de <html> et sous le contenu (cf. `.ambient-backdrop` dans globals.css).
export function AmbientBackdrop() {
  return <div aria-hidden className="ambient-backdrop" />;
}
