# Suivi SEO — 17 décembre 2026

Source : propriété de domaine `pixelprestige.fr` dans Google Search Console. Les données de performance ci-dessous couvrent la période affichée du 1er novembre au 15 décembre 2026. Le rapport d'indexation a été mis à jour le 14 décembre : ses chiffres ne reflètent pas encore l'article publié le 17 décembre.

## Point de départ

| Indicateur | Valeur |
| --- | ---: |
| Impressions Web | 833 |
| Clics Web | 9 |
| CTR moyen | 1,1 % |
| Position moyenne | 7,6 |
| Pages indexées | 26 |
| Pages non indexées | 38 |
| France | 417 impressions, 6 clics |
| Mobile | 472 impressions, 7 clics |

La requête `pixel prestige` représente 313 impressions et 3 clics. L'accueil anglais `/en/` compte 294 impressions ; l'accueil français `/fr/`, 46. Ces chiffres sont trop petits pour conclure à une préférence des utilisateurs pour une langue.

Les 38 URL non indexées comprennent 19 redirections attendues, 4 anciennes URL en 404, une page en double sur `api.pixelprestige.fr`, 10 URL explorées mais non indexées (dont des ressources techniques) et 4 articles détectés mais non explorés. Il ne faut pas traiter ces 38 URL comme 38 pages éditoriales perdues.

## Actions réalisées le 17 décembre

- Les quatre anciennes URL `/services`, `/a-propos`, `/process` et `/blog` redirigent en production avec un code 301 vers les pages françaises correspondantes.
- Le sitemap en production contient 32 URL canoniques et 16 dates `lastmod`, réservées aux articles. Le sitemap a été renvoyé dans Search Console, qui a confirmé « Sitemap envoyé ». Sa dernière lecture affichée reste au 9 décembre : attendre le prochain traitement pour vérifier que Google découvre les 32 URL.
- Search Console a confirmé « Indexation demandée » pour les deux versions de l'article PWA, les quatre versions des articles « erreurs » et « préparer », ainsi que `/en/blog/refondre-son-site-vitrine/`. Ce sont sept URL au total. Ces demandes placent les pages dans une file d'exploration, sans garantir l'indexation.

## Prochain contrôle

- Comparer une période de 28 jours à la précédente : clics et impressions **hors marque**, requêtes françaises liées aux services, clics sur les articles, et état d'indexation des sept URL demandées.
- Vérifier séparément les résultats de PageSpeed Insights, car le rapport Core Web Vitals n'a pas assez de données terrain.
- Si `/en/blog/refondre-son-site-vitrine/` reste non indexé après une nouvelle exploration, examiner sa valeur éditoriale et sa différenciation. Lors du contrôle du 17 décembre, Google indiquait une exploration réussie le 1er novembre, l'indexation autorisée et l'URL canonique déclarée retenue ; le rapport ne donne pas de cause technique précise pour son exclusion.

## Articles à suivre

- `/fr/blog/application-web-pwa-ou-application-mobile/` et sa version anglaise : publiés le 17 décembre, inconnus de l'index au moment du contrôle ; le test actif confirme que l'URL française est accessible et indexable.
- `/fr/blog/erreurs-site-web-visiteurs/`, `/en/blog/erreurs-site-web-visiteurs/`, `/fr/blog/preparer-projet-web-agence/` et `/en/blog/preparer-projet-web-agence/` : détectés mais non explorés selon le rapport du 14 décembre.
- `/en/blog/refondre-son-site-vitrine/` : exploré mais non indexé selon le rapport du 14 décembre. Les autres URL de cette catégorie sont surtout des variantes anciennes ou des fichiers techniques ; vérifier leur statut actuel avant toute correction éditoriale.
