// Range les fichiers à plat dans les bons dossiers Next.js avant le build
import fs from "node:fs"; import path from "node:path";
const map = {
  "p-accueil.tsx": "app/page.tsx",
  "p-creator.tsx": "app/creator/page.tsx",
  "p-video.tsx": "app/video/page.tsx",
  "p-links.tsx": "app/dashboard/links/page.tsx",
  "p-contenus.tsx": "app/dashboard/contenus/page.tsx",
  "p-profil.tsx": "app/dashboard/profil/page.tsx",
  "p-hub.tsx": "app/admin/page.tsx",
  "p-challenge.tsx": "app/challenge/page.tsx",
  "p-adm-challenges.tsx": "app/admin/challenges/page.tsx",
  "p-admin.tsx": "app/admin/contenu/page.tsx",
  "p-couronnes.tsx": "app/admin/couronnes/page.tsx",
  "p-resultats.tsx": "app/resultats/page.tsx",
  "p-lancer-defi.tsx": "app/lancer-un-defi/page.tsx",
  "p-sponsoriser.tsx": "app/sponsoriser/page.tsx",
  "p-adm-demandes.tsx": "app/admin/demandes/page.tsx",
  "p-adm-pubs.tsx": "app/admin/publicites/page.tsx",
  "p-tiktok-callback.tsx": "app/auth/tiktok/page.tsx",
  "p-confidentialite.tsx": "app/confidentialite/page.tsx",
  "p-conditions.tsx": "app/conditions/page.tsx",
  "TikTokLogin.tsx": "components/TikTokLogin.tsx",
  "TikTokVideos.tsx": "components/TikTokVideos.tsx",
  "TikTokRemove.tsx": "components/TikTokRemove.tsx",
  "layout.tsx": "app/layout.tsx",
  "ui.tsx": "components/ui.tsx",
  "PromoLinks.tsx": "components/PromoLinks.tsx",
  "DesignV2.tsx": "components/DesignV2.tsx",
  "catalog.ts": "lib/catalog.ts",
  "supabase.ts": "lib/supabase.ts",
  "crownImg.ts": "lib/crownImg.ts",
  "maquette.html": "public/maquette.html",
  "story-poster.png": "public/stories/assets/poster.png",
  "story-logo.png": "public/stories/assets/logo.png",
  "sitemap.xml": "public/sitemap.xml",
  "robots.txt": "public/robots.txt",
  "couronne.mp4": "public/couronne.mp4",
  "wa-assistance.png": "public/wa-assistance.png",
  "couronne-poster.jpg": "public/couronne-poster.jpg",
};
for (const [src, dest] of Object.entries(map)) {
  if (!fs.existsSync(src)) { console.log("absent:", src); continue; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(src, dest); console.log(src, "->", dest);
}
// supprime les anciennes routes dynamiques (incompatibles avec GitHub Pages)
fs.rmSync("app/creator/[handle]", { recursive: true, force: true });
fs.rmSync("app/video/[id]", { recursive: true, force: true });
