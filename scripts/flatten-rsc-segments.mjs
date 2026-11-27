// Post-build : rend les fichiers de préchargement RSC de l'export statique
// atteignables par le navigateur.
//
// Next écrit les « segments » d'une page dans des sous-dossiers :
//   out/fr/services/__next.$d$locale/services/__PAGE__.txt
// mais le client les demande à plat, avec des points :
//   /fr/services/__next.$d$locale.services.__PAGE__.txt
// Sur un hébergement statique (Hostinger) ces requêtes tombent donc en 404 : la
// navigation fonctionne quand même (le client se rabat sur la page complète), mais
// sans préchargement, donc plus lentement, et la console se remplit d'erreurs.
// On copie chaque fichier imbriqué sous son nom « à plat », à côté des autres.
import { copyFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "out");
let copied = 0;

async function flatten(pageDir, segmentDir, prefix) {
  for (const entry of await readdir(segmentDir, { withFileTypes: true })) {
    const full = path.join(segmentDir, entry.name);

    if (entry.isDirectory()) {
      await flatten(pageDir, full, `${prefix}.${entry.name}`);
    } else if (entry.name.endsWith(".txt")) {
      await copyFile(full, path.join(pageDir, `${prefix}.${entry.name}`));
      copied += 1;
    }
  }
}

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const full = path.join(dir, entry.name);

    if (entry.name.startsWith("__next.")) {
      await flatten(dir, full, entry.name);
    } else if (entry.name !== "_next") {
      await walk(full);
    }
  }
}

try {
  await stat(OUT);
  await walk(OUT);
  console.log(`[flatten-rsc-segments] ${copied} fichier(s) de préchargement mis à plat`);
} catch (error) {
  // Ne bloque jamais la mise en ligne : sans ce correctif le site fonctionne, juste moins vite.
  console.warn("[flatten-rsc-segments] ignoré :", error instanceof Error ? error.message : error);
}
