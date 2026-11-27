import path from "path";
import type { NextConfig } from "next";

// Le site est un export statique. En développement on n'active pas `output: "export"` :
// sinon une adresse dynamique inconnue (article de blog supprimé, langue inexistante…)
// affiche l'écran d'erreur de Next au lieu de la vraie page 404 (app/not-found.tsx), que
// l'hébergeur sert en production. Le build reste strictement statique.
const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  output: isDev ? undefined : "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
