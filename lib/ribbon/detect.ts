// Script inline exécuté avant le premier affichage (comme celui du thème) : pose
// `data-immersive` sur <html> quand l'appareil peut afficher le ruban WebGL.
// Sans cet attribut, le site reste sur sa version CSS (P voxel statique).
// Conditions : WebGL2 disponible, pas de `prefers-reduced-motion`, pas d'économie
// de données. `?immersive=0` force le repli (pratique pour comparer).
export const immersiveInitScript = `(function(){try{var d=document.documentElement,c=navigator.connection;if(window.WebGL2RenderingContext&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!(c&&c.saveData)&&location.search.indexOf("immersive=0")<0){d.dataset.immersive="1"}}catch(e){}})();`;
