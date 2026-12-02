// Range les fichiers à plat dans les bons dossiers Next.js avant le build
import fs from "node:fs"; import path from "node:path";
const map = {
  "p-accueil.tsx": "app/page.tsx",
  "p-creator.tsx": "app/creator/page.tsx",
  "p-video.tsx": "app/video/page.tsx",
  "p-links.tsx": "app/dashboard/links/page.tsx",
  "p-contenus.tsx": "app/dashboard/contenus/page.tsx",
  "p-hub.tsx": "app/admin/page.tsx",
  "p-couronnes.tsx": "app/admin/couronnes/page.tsx",
  "p-admin.tsx": "app/admin/contenu/page.tsx",
  "layout.tsx": "app/layout.tsx",
  "ui.tsx": "components/ui.tsx",
  "PromoLinks.tsx": "components/PromoLinks.tsx",
  "CrownSponsors.tsx": "components/CrownSponsors.tsx", // <-- manquait : sans lui le build échoue et l'ancien site reste en ligne
  "catalog.ts": "lib/catalog.ts",
  "supabase.ts": "lib/supabase.ts",
  "maquette.html": "public/maquette.html",
};
let missing = 0;
for (const [src, dest] of Object.entries(map)) {
  if (!fs.existsSync(src)) { console.log("ABSENT:", src); missing++; continue; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(src, dest); console.log(src, "->", dest);
}
// supprime les anciennes routes dynamiques (incompatibles avec GitHub Pages)
fs.rmSync("app/creator/[handle]", { recursive: true, force: true });
fs.rmSync("app/video/[id]", { recursive: true, force: true });
// les doublons « _1 » ne sont jamais utilisés : on les signale pour éviter de croire qu'ils sont déployés
for (const f of fs.readdirSync(".")) if (/_1\.(tsx|ts)$/.test(f)) console.log("IGNORÉ (doublon) :", f);
if (missing) { console.error(missing + " fichier(s) absent(s) : vérifiez avant de publier."); process.exit(1); }
