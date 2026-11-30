// Détection du mode immersif : l'appareil peut-il afficher le ruban WebGL ?
//
// Conditions : WebGL2 AVEC accélération matérielle, pas de `prefers-reduced-motion`,
// pas d'économie de données. `?immersive=0` force le repli (pratique pour comparer).
// Quand la réponse est oui, `<html data-immersive>` est posé ; sans cet attribut,
// le site reste sur sa version CSS.
//
// Pourquoi exiger l'accélération matérielle : sans carte graphique utilisable
// (machine virtuelle, bureau à distance, pilote bloqué… et les serveurs de mesure
// comme PageSpeed), le navigateur calcule le WebGL avec le processeur. Le ruban
// bloque alors la page pendant plusieurs secondes. On demande donc un contexte avec
// `failIfMajorPerformanceCaveat` : il est refusé (en quelques millisecondes) quand le
// rendu serait logiciel. Le résultat est gardé pour la session (`pp-gl`), le test
// n'est fait qu'une fois ; le canvas de test est réutilisé par le fond animé.

declare global {
  interface Window {
    /** Canvas du test d'accélération, repris tel quel par le fond animé. */
    __ppCanvas?: HTMLCanvasElement;
  }
}

const GL_KEY = "pp-gl";

/** Options du contexte de test : ce sont celles du fond animé, qui réutilise le canvas. */
export const PROBE_CONTEXT: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "low-power",
  failIfMajorPerformanceCaveat: true,
};

/** Mémorise pour la session que le WebGL accéléré n'est pas utilisable. */
export function rememberNoGl() {
  try {
    window.sessionStorage.setItem(GL_KEY, "0");
  } catch {
    // Stockage indisponible : le test sera simplement refait.
  }
}

/** Même test que le script inline ci-dessous, pour le code client. */
export function canRunImmersive(): boolean {
  try {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    if (
      !("WebGL2RenderingContext" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      connection?.saveData ||
      window.location.search.includes("immersive=0")
    ) {
      return false;
    }

    let known: string | null = null;

    try {
      known = window.sessionStorage.getItem(GL_KEY);
    } catch {
      // Stockage indisponible.
    }

    if (known === null) {
      const canvas = document.createElement("canvas");
      const ok = Boolean(canvas.getContext("webgl2", PROBE_CONTEXT));

      known = ok ? "1" : "0";

      if (ok) {
        window.__ppCanvas = canvas;
      }

      try {
        window.sessionStorage.setItem(GL_KEY, known);
      } catch {
        // Stockage indisponible.
      }
    }

    return known === "1";
  } catch {
    return false;
  }
}

// Script inline exécuté avant le premier affichage (comme celui du thème), pour
// que la mise en page immersive soit en place sans à-coup. Il est doublé par
// `DocumentBoot` : quand une page est entièrement reconstruite côté navigateur,
// les scripts inline ne s'exécutent pas. Même logique que `canRunImmersive`.
export const immersiveInitScript = `(function(){try{var d=document.documentElement,n=navigator.connection,k="${GL_KEY}",v=null;if(!window.WebGL2RenderingContext||matchMedia("(prefers-reduced-motion: reduce)").matches||(n&&n.saveData)||location.search.indexOf("immersive=0")>=0)return;try{v=sessionStorage.getItem(k)}catch(e){}if(v===null){var c=document.createElement("canvas");v=c.getContext("webgl2",${JSON.stringify(PROBE_CONTEXT)})?"1":"0";if(v==="1")window.__ppCanvas=c;try{sessionStorage.setItem(k,v)}catch(e){}}if(v==="1")d.dataset.immersive="1"}catch(e){}})();`;
