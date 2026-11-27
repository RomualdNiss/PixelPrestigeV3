// Détection du mode immersif : l'appareil peut-il afficher le ruban WebGL ?
// Conditions : WebGL2 disponible, pas de `prefers-reduced-motion`, pas d'économie
// de données. `?immersive=0` force le repli (pratique pour comparer).
// Quand la réponse est oui, `<html data-immersive>` est posé ; sans cet attribut,
// le site reste sur sa version CSS.

/** Même test que le script inline ci-dessous, pour le code client. */
export function canRunImmersive(): boolean {
  try {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    return (
      "WebGL2RenderingContext" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !connection?.saveData &&
      !window.location.search.includes("immersive=0")
    );
  } catch {
    return false;
  }
}

// Script inline exécuté avant le premier affichage (comme celui du thème), pour
// que la mise en page immersive soit en place sans à-coup. Il est doublé par
// `DocumentBoot` : quand une page est entièrement reconstruite côté navigateur,
// les scripts inline ne s'exécutent pas.
export const immersiveInitScript = `(function(){try{var d=document.documentElement,c=navigator.connection;if(window.WebGL2RenderingContext&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(c&&c.saveData)&&location.search.indexOf("immersive=0")<0){d.dataset.immersive="1"}}catch(e){}})();`;
