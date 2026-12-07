// Génère les Web Stories Google (AMP) de TUBETOP + une page-hub + le sitemap, avant `next build`.
// - Story permanente « Devenir Roi ou Reine » (toujours créée).
// - Stories automatiques : verdict de la dernière semaine (Roi/Reine) et podiums des challenges terminés,
//   lues dans Supabase (fonction publique tubetop_final_results). Si Supabase est injoignable, seule la story permanente est créée.
// Variables facultatives : SITE_URL (adresse complète du site), NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY.
import fs from "node:fs";

const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://acuidfcrvyqrnwsessvl.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_3R8QzjtI90gSq4Zd2KZdNg_caB_BrWK";
const basePath = (fs.readFileSync("next.config.mjs", "utf8").match(/basePath:\s*"([^"]*)"/) || [, ""])[1];
// Adresse publique : SITE_URL (adresse complète) > dépôt GitHub Pages (déduit de GITHUB_REPOSITORY) > https://tubetop.top
const [ghOwner, ghRepo] = (process.env.GITHUB_REPOSITORY || "").split("/");
const SITE = (process.env.SITE_URL || "https://tubetop.top" + basePath).replace(/\/+$/, "");
const OUT = "public/stories";
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fr = (n) => Number(n ?? 0).toLocaleString("fr-FR");
const money = (a, c) => (a == null ? "" : `${fr(Math.round(a))} ${!c || c === "XOF" ? "FCFA" : c}`);
const wk = (s) => { const a = new Date(s + "T00:00:00Z"), b = new Date(a.getTime() + 6 * 864e5); const f = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }); return `Semaine du ${f(a)} au ${f(b)}`; };
const url = (p) => `${SITE}/${p}`;

const BOILER = `<style amp-boilerplate>body{-webkit-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-moz-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-ms-animation:-amp-start 8s steps(1,end) 0s 1 normal both;animation:-amp-start 8s steps(1,end) 0s 1 normal both}@-webkit-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-moz-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-ms-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-o-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}</style><noscript><style amp-boilerplate>body{-webkit-animation:none;-moz-animation:none;-ms-animation:none;animation:none}</style></noscript>`;
const CSS = `
amp-story{font-family:Arial,Helvetica,sans-serif;color:#fff}
.bg{background:radial-gradient(circle at 50% 18%,#12307a 0%,#050d24 55%,#030814 100%)}
.bgk{background:radial-gradient(circle at 50% 22%,#6b4d05 0%,#0a1030 58%,#030814 100%)}
.bgq{background:radial-gradient(circle at 50% 22%,#0d4d9a 0%,#0a1030 58%,#030814 100%)}
.c{text-align:center;align-content:center;justify-content:center;padding:0 24px}
.full{width:100%;height:100%}
.dim{opacity:.35}
.tag{font-size:13px;font-weight:700;letter-spacing:.3em;color:#3da0ff;margin:0 0 14px}
.gold{color:#f5c542}.cy{color:#3da0ff}
h1{font-size:40px;line-height:1.05;margin:0 0 14px;font-weight:900;letter-spacing:.04em;text-shadow:0 0 22px rgba(61,160,255,.8)}
h2{font-size:30px;line-height:1.1;margin:0 0 12px;font-weight:900}
p{font-size:19px;line-height:1.4;margin:0;color:#dbe6ff}
.big{font-size:56px;font-weight:900;margin:6px 0;text-shadow:0 0 24px currentColor}
.av{border-radius:50%;border:3px solid #fff;margin:0 auto 14px}
.prize{display:inline-block;margin-top:16px;padding:10px 20px;border-radius:12px;background:#f5c542;color:#0a1030;font-weight:900;font-size:22px}
.sm{font-size:14px;color:#9fb0d0;margin-top:12px}
`;

function page(id, cls, inner, extra = "") {
  return `<amp-story-page id="${id}" auto-advance-after="7s"${extra}>
<amp-story-grid-layer template="fill"><div class="${cls} full"></div></amp-story-grid-layer>
<amp-story-grid-layer template="vertical" class="c">${inner}</amp-story-grid-layer>
</amp-story-page>`;
}
const cover = (tag, title, sub) => `<amp-story-page id="cover" auto-advance-after="7s">
<amp-story-grid-layer template="fill"><div class="bg full"></div></amp-story-grid-layer>
<amp-story-grid-layer template="fill"><amp-img class="dim" src="${esc(url("stories/assets/poster.png"))}" width="720" height="960" layout="fill" alt="TUBETOP"></amp-img></amp-story-grid-layer>
<amp-story-grid-layer template="vertical" class="c"><p class="tag" animate-in="fade-in">${esc(tag)}</p><h1 animate-in="fly-in-bottom" animate-in-delay=".2s">${esc(title)}</h1><p animate-in="fade-in" animate-in-delay=".5s">${esc(sub)}</p></amp-story-grid-layer>
</amp-story-page>`;

const cta = (text, href, label) => `<amp-story-page id="cta" auto-advance-after="7s">
<amp-story-grid-layer template="fill"><div class="bg full"></div></amp-story-grid-layer>
<amp-story-grid-layer template="vertical" class="c"><p class="tag">TUBETOP</p><h2 class="gold">${esc(text)}</h2><p>Découvre les vidéos qui font le buzz, participe aux challenges et vise la couronne.</p></amp-story-grid-layer>
<amp-story-page-outlink layout="nodisplay" theme="custom" cta-accent-color="#f5c542" cta-accent-element="background"><a href="${esc(href)}">${esc(label)}</a></amp-story-page-outlink>
</amp-story-page>`;

function story({ slug, title, desc, pages }) {
  const canonical = url(`stories/${slug}.html`);
  const html = `<!doctype html>
<html amp lang="fr">
<head>
<meta charset="utf-8">
<script async src="https://cdn.ampproject.org/v0.js"></script>
<script async custom-element="amp-story" src="https://cdn.ampproject.org/v0/amp-story-1.0.js"></script>
<title>${esc(title)}</title>
<link rel="canonical" href="${esc(canonical)}">
<meta name="viewport" content="width=device-width,minimum-scale=1,initial-scale=1">
<meta name="description" content="${esc(desc)}">
${BOILER}
<style amp-custom>${CSS}</style>
</head>
<body>
<amp-story standalone title="${esc(title)}" publisher="TUBETOP" publisher-logo-src="${esc(url("stories/assets/logo.png"))}" poster-portrait-src="${esc(url("stories/assets/poster.png"))}">
${pages.join("\n")}
</amp-story>
</body>
</html>
`;
  fs.writeFileSync(`${OUT}/${slug}.html`, html);
  return { slug, title, desc, loc: canonical };
}

const crownPage = (w, i) => {
  const king = w.crown === "king";
  return page(`c${i}`, king ? "bgk" : "bgq",
    `<p class="tag ${king ? "gold" : "cy"}">${king ? "ROI DU MALI" : "REINE DU MALI"}</p>
${w.avatar ? `<amp-img class="av" src="${esc(w.avatar)}" width="170" height="170" layout="fixed" alt="${esc(w.name)}"></amp-img>` : ""}
<h2>${esc(w.name)}</h2><p>@${esc(w.handle)}</p>
<div class="big ${king ? "gold" : "cy"}">${fr(w.score)}</div><p>points de la semaine</p>
${money(w.amount, w.currency) ? `<div class="prize">${esc(money(w.amount, w.currency))}</div>` : ""}`);
};
const rankPage = (p) => page(`r${p.rank}`, p.rank === 1 ? "bgk" : "bgq",
  `<p class="tag ${p.rank === 1 ? "gold" : "cy"}">${p.rank === 1 ? "1ʳᵉ PLACE" : p.rank + "ᵉ PLACE"}</p>
${p.avatar ? `<amp-img class="av" src="${esc(p.avatar)}" width="150" height="150" layout="fixed" alt="${esc(p.name)}"></amp-img>` : ""}
<h2>${esc(p.name)}</h2><div class="big ${p.rank === 1 ? "gold" : "cy"}">${fr(p.score)} pts</div>
<p>${fr(p.views)} vues · ${fr(p.likes)} j’aime · ${fr(p.shares)} partages</p>
${money(p.amount, "XOF") ? `<div class="prize">${esc(money(p.amount, "XOF"))}</div>` : ""}`);

async function load() {
  if (process.env.STORIES_DATA_FILE) return JSON.parse(fs.readFileSync(process.env.STORIES_DATA_FILE, "utf8"));
  if (!KEY) { console.log("stories: pas de clé Supabase, story permanente seulement"); return null; }
  try {
    const r = await fetch(`${SUPA}/rest/v1/rpc/tubetop_final_results`, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${KEY}` }, body: JSON.stringify({ p_limit: 3 }) });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json();
  } catch (e) { console.log("stories: Supabase injoignable (" + e.message + "), story permanente seulement"); return null; }
}

fs.mkdirSync(`${OUT}/assets`, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith(".html")) fs.rmSync(`${OUT}/${f}`);
for (const [s, d] of [["story-poster.png", "poster.png"], ["story-logo.png", "logo.png"]]) {
  if (fs.existsSync(s)) fs.copyFileSync(s, `${OUT}/assets/${d}`);
  else if (!fs.existsSync(`${OUT}/assets/${d}`)) console.log("stories: image absente", s);
}

const list = [];
list.push(story({
  slug: "devenir-roi-ou-reine",
  title: "Comment devenir Roi ou Reine TUBETOP",
  desc: "Chaque semaine, TUBETOP couronne un Roi et une Reine parmi les créateurs du Mali. Découvre le score, les gains et comment participer.",
  pages: [
    cover("LA COURONNE TUBETOP", "Deviens Roi ou Reine", "Le classement hebdomadaire des créateurs du Mali"),
    page("p1", "bg", `<p class="tag">CHAQUE SEMAINE</p><h2>Un Roi et une Reine</h2><p>Chaque semaine, le créateur et la créatrice les plus performants reçoivent la couronne TUBETOP.</p>`),
    page("p2", "bg", `<p class="tag">LE SCORE</p><h2>Vues + 3 × j’aime + 5 × partages</h2><p>Plus tes vidéos sont regardées, aimées et partagées sur TUBETOP, plus ton score monte.</p>`),
    page("p3", "bgk", `<p class="tag gold">LES GAINS</p><h2 class="gold">70 % de la cagnotte</h2><p>70 % de la cagnotte de la semaine est reversée aux gagnants. Résultat publié automatiquement.</p>`),
    cta("Prêt à viser la couronne ?", url("challenge/"), "Participer"),
  ],
}));

const data = await load();
const c0 = data?.crowns?.[0];
if (c0?.winners?.length) {
  list.push(story({
    slug: `verdict-${c0.week_start}`,
    title: `Roi et Reine TUBETOP — ${wk(c0.week_start)}`,
    desc: `Résultat final des couronnes TUBETOP : ${c0.winners.map((w) => w.name).join(" et ")}. ${wk(c0.week_start)}.`,
    pages: [cover("VERDICT FINAL", "Roi & Reine", wk(c0.week_start)), ...c0.winners.map(crownPage), cta("Le prochain verdict arrive", url("resultats/"), "Voir les résultats")],
  }));
}
for (const ch of data?.challenges ?? []) {
  if (!ch.podium?.length) continue;
  list.push(story({
    slug: `podium-${String(ch.id).slice(0, 8)}`,
    title: `Podium du challenge ${ch.title} — TUBETOP`,
    desc: `Résultat final du challenge « ${ch.title} » : ${ch.podium.map((p) => p.name).join(", ")}.`,
    pages: [cover("CHALLENGE TERMINÉ", ch.title, "Le podium final"), ...[...ch.podium].sort((a, b) => b.rank - a.rank).map(rankPage), cta("Un nouveau challenge t’attend", url("challenge/"), "Participer")],
  }));
}

// Page-hub (liens crawlables vers toutes les stories)
fs.writeFileSync(`${OUT}/index.html`, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Web Stories TUBETOP</title><meta name="description" content="Les Web Stories TUBETOP : couronnes Roi et Reine, podiums des challenges."><link rel="canonical" href="${esc(url("stories/"))}"><style>body{margin:0;padding:28px 18px;background:#030814;color:#fff;font-family:Arial,sans-serif}main{max-width:640px;margin:0 auto}h1{color:#f5c542}a{display:block;margin:12px 0;padding:14px 16px;border:1px solid rgba(70,130,255,.4);border-radius:12px;color:#fff;text-decoration:none;background:#0a1432}small{color:#9fb0d0;display:block;margin-top:4px}</style></head><body><main><h1>Web Stories TUBETOP</h1>${list.map((s) => `<a href="${esc(s.loc)}">${esc(s.title)}<small>${esc(s.desc)}</small></a>`).join("")}<a href="${esc(url(""))}">← Retour au site</a></main></body></html>`);

// Sitemap (à soumettre dans Google Search Console)
const urls = [[url(""), "daily"], [url("resultats/"), "daily"], [url("challenge/"), "daily"], [url("stories/"), "weekly"], ...["lancer-un-defi/", "sponsoriser/", "confidentialite/", "conditions/"].map((p) => [url(p), "monthly"]), ...list.map((s) => [s.loc, "weekly"])];
fs.writeFileSync("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([l, f]) => `<url><loc>${esc(l)}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq></url>`).join("\n")}\n</urlset>\n`);
console.log(`stories: ${list.length} story(ies) générée(s) →`, list.map((s) => s.slug).join(", "));
