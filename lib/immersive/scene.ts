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
