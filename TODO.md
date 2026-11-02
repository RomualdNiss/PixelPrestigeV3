# À faire

## Contenu

- [ ] **Blog : ajouter 1 à 2 articles** (FR + EN) dans `content/blog-content.ts` — prochainement.
- [ ] Relire les nouveaux textes FR/EN de la home dans `content/site-content.ts` : puces du hero (`heroChips`), libellés des mockups (`mockups`), CTA collant (`stickyCta`).
- [ ] Renseigner `sourceUrl` sur les témoignages (`testimonials`) si les liens des avis Google sont disponibles.

## Après mise en ligne

- [ ] Vérifier sur Hostinger que `public/.htaccess` est bien pris en compte : `/` → `/fr/` en 301, en-têtes `content-encoding` et `cache-control`, types MIME `.webp` / `.woff2`.
- [ ] Mesurer sur PageSpeed Insights (mobile + desktop) et consigner les scores.
- [ ] Tester le P voxel sur Safari (iOS + macOS) et Firefox : si `preserve-3d` est aplati, basculer sur le repli SVG isométrique (géométrie déjà dans `lib/voxel-p.ts`).
