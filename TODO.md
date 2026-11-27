# À faire

## Refonte immersive (branche `immersive`, pas encore en ligne)

- [ ] **Validation par l'owner** du parcours, des formes et des pages intérieures, puis fusion dans `master` et mise en ligne.
- [ ] Mesurer sur PageSpeed Insights après mise en ligne (les mesures Lighthouse locales sont pessimistes) et comparer au 100/100 de la version précédente.
- [ ] Tester sur de vrais appareils : iPhone (Safari), Android milieu de gamme, Firefox, écran 4K. Points à regarder : fluidité du scroll, lisibilité du ruban sur petit écran, autonomie.
- [ ] Relire les textes ajoutés pour le parcours dans `content/site-content.ts` (`home.journey` : noms de chapitres du HUD, étiquettes autour des formes), en FR et en EN.
- [ ] Relire les textes de la page 404 (`app/not-found.tsx`, FR + EN) et vérifier en ligne qu'une adresse inconnue sous `/en/…` l'affiche bien en anglais.
- [ ] Pages légales (`mentions-legales`, `politique-confidentialite`) : elles ont le nouveau fond mais gardent leur ancienne mise en page de texte.

## Contenu

- [ ] **Blog : relire les deux articles ajoutés le 2026-11-27** (FR + EN) dans `content/blog-content.ts` avant mise en ligne : « 7 erreurs qui font fuir les visiteurs de votre site » et « Projet de site web : que préparer avant de contacter une agence ? ».
- [ ] Relire les textes FR/EN de la home dans `content/site-content.ts` : puces du hero (`heroChips`), libellés des mockups (`mockups`), CTA collant (`stickyCta`).
- [ ] Renseigner `sourceUrl` sur les témoignages (`testimonials`) si les liens des avis Google sont disponibles.

## Après mise en ligne

- [ ] Vérifier sur Hostinger que `public/.htaccess` est bien pris en compte : `/` → `/fr/` en 301, en-têtes `content-encoding` et `cache-control`, types MIME `.webp` / `.woff2`.
- [ ] Vérifier le repli sans WebGL (`?immersive=0`) sur le site en ligne : le P voxel CSS doit s'afficher dans le hero (tester aussi Safari et Firefox, où `preserve-3d` peut être aplati).
