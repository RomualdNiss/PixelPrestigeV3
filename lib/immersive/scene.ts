/** Événement émis sur `window` quand le rendu doit se mettre en pause ou reprendre
 *  (jeu caché ouvert par-dessus la page : `<html data-game>`). */
export const PAUSE_EVENT = "pp-immersive-pause";

/** Vrai tant qu'un plein écran (le Snake) masque la page : inutile de dessiner derrière. */
export function isPaused(): boolean {
  return document.hidden || document.documentElement.dataset.game === "1";
}

// État partagé entre le ruban et le fond (deux moteurs chargés séparément) : le
// ruban y écrit où il se trouve et l'« énergie » du chapitre, le fond les lit pour
// poser son halo et régler l'intensité de l'aurore. Simple objet muté, sans React.
export const sceneState = {
  /** Position du ruban à l'écran (0 … 1, origine en haut à gauche). */
  focusX: 0.5,
  focusY: 0.5,
  /** Intensité du halo derrière le ruban (0 = pas de ruban à l'écran). */
  focus: 0,
  /** Intensité générale de l'aurore pour le chapitre courant. */
  energy: 1,
};
