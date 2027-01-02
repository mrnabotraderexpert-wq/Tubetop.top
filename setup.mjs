import fs from "node:fs";
fs.rmSync("app", { recursive: true, force: true });
fs.mkdirSync("app");
for (const [from, to] of [["layout.tsx","layout.tsx"],["studio.tsx","page.tsx"],["style.css","style.css"],["voix.tsx","voix.tsx"],["affiliation.tsx","affiliation.tsx"],["cadeau.tsx","cadeau.tsx"]]) fs.copyFileSync(from, "app/" + to);

// Fichiers nécessaires à l'application Android (manifeste et icônes).
fs.mkdirSync("public", { recursive: true });
// Page d'essai Drama voice.
if (fs.existsSync("drama.html")) fs.copyFileSync("drama.html", "public/drama.html");
const icons = [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any maskable" }));
for (const f of ["casque", "p1", "p2", "p3"]) fs.copyFileSync(`${f}.webp`, `public/${f}.webp`);
// Images d'aperçu (WhatsApp, Facebook) et page des liens cadeaux.
for (const f of ["og.jpg", "og-cadeau.jpg"]) fs.copyFileSync(f, "public/" + f);
fs.mkdirSync("app/c");
fs.copyFileSync("lien-cadeau.tsx", "app/c/page.tsx");
for (const s of [192, 512]) if (fs.existsSync(`icon-${s}.png`)) fs.copyFileSync(`icon-${s}.png`, `public/icon-${s}.png`);
// Pour Google : plan du site et autorisation d'exploration.
fs.writeFileSync("public/robots.txt", "User-agent: *\nAllow: /\n\nSitemap: https://tubetop.top/sitemap.xml\n");
fs.writeFileSync("public/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://tubetop.top/</loc></url></urlset>\n');
fs.writeFileSync("public/manifest.webmanifest", JSON.stringify({
  name: "TubeTop — Studio musical", short_name: "TubeTop", lang: "fr", id: "/", start_url: "/", scope: "/",
  display: "standalone", background_color: "#03031a", theme_color: "#03031a", icons,
}));
