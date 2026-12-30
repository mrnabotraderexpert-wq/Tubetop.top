import fs from "node:fs";
fs.rmSync("app", { recursive: true, force: true });
fs.mkdirSync("app");
for (const [from, to] of [["layout.tsx","layout.tsx"],["studio.tsx","page.tsx"],["style.css","style.css"],["voix.tsx","voix.tsx"],["affiliation.tsx","affiliation.tsx"],["cadeau.tsx","cadeau.tsx"]]) fs.copyFileSync(from, "app/" + to);

// Fichiers nécessaires à l'application Android (manifeste et icônes).
fs.mkdirSync("public", { recursive: true });
const icons = [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any maskable" }));
for (const f of ["casque", "p1", "p2", "p3"]) fs.copyFileSync(`${f}.webp`, `public/${f}.webp`);
for (const s of [192, 512]) if (fs.existsSync(`icon-${s}.png`)) fs.copyFileSync(`icon-${s}.png`, `public/icon-${s}.png`);
fs.writeFileSync("public/manifest.webmanifest", JSON.stringify({
  name: "TubeTop — Studio musical", short_name: "TubeTop", lang: "fr", id: "/", start_url: "/", scope: "/",
  display: "standalone", background_color: "#03031a", theme_color: "#03031a", icons,
}));
