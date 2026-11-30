# À faire

## Refonte immersive (en ligne depuis le 2026-11-30)

- [ ] **Mesurer sur PageSpeed Insights** (mobile + desktop) et comparer au 100/100 de la version précédente. Les mesures Lighthouse faites en local sont trop instables pour conclure (57 à 85 en mobile sur la même page).
- [ ] Tester sur de vrais appareils : iPhone (Safari), Android milieu de gamme, Firefox, écran 4K. Points à regarder : fluidité du scroll, lisibilité du ruban sur petit écran, autonomie.
- [ ] Relire les textes ajoutés pour le parcours dans `content/site-content.ts` (`home.journey`), ceux de la page 404 (`app/not-found.tsx`) et du Snake, en FR et en EN.
- [ ] Raccourcir les titres (> 65 caractères) et descriptions (> 160) trop longs : Méthode, À propos, Services, accueil FR ; plusieurs pages EN.
- [ ] Pages légales : elles ont le nouveau fond mais gardent leur ancienne mise en page de texte.
- [ ] Page Réalisations : hors sitemap et `noindex` tant qu'elle n'affiche que des études de cas d'exemple ; à réactiver avec de vraies réalisations.

## Contenu

- [ ] **Blog : relire les deux articles ajoutés le 2026-11-27** (FR + EN) dans `content/blog-content.ts` avant mise en ligne : « 7 erreurs qui font fuir les visiteurs de votre site » et « Projet de site web : que préparer avant de contacter une agence ? ».
- [ ] Relire les textes FR/EN de la home dans `content/site-content.ts` : puces du hero (`heroChips`), libellés des mockups (`mockups`), CTA collant (`stickyCta`).
- [ ] Renseigner `sourceUrl` sur les témoignages (`testimonials`) si les liens des avis Google sont disponibles.

## Vérifié en ligne le 2026-11-30

- Redirections : `/` → `/fr/`, http → https, www → sans www (301).
- Compression brotli, `cache-control` et en-têtes de sécurité servis par `.htaccess`.
- Page 404 personnalisée (FR / EN), sitemap (30 URL, slash final), robots.txt.
- Aucune requête en erreur ni erreur console sur l'accueil ; ruban et fond animé actifs.
