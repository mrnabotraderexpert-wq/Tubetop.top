"use client";
import Link from "next/link";
import type { Creator, Video } from "@/lib/catalog";

export const LISTING_LABEL: Record<string, string> = {
  referenced: "Référencé par TUBETOP", claimed: "Profil revendiqué", verified: "Vérifié par TUBETOP",
};
export const fmt = (n?: number | null) => n == null ? "—" : n.toLocaleString("fr-FR");
const dur = (s?: number | null) => s == null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Avatar({ c, size = 40 }: { c?: Creator; size?: number }) {
  const ini = (c?.public_name ?? "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return c?.avatar_url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className="tt-av" src={c.avatar_url} alt="" width={size} height={size} style={{ width: size, height: size }} />
    : <div className="tt-av" style={{ width: size, height: size, fontSize: size / 3 }}>{ini}</div>;
}

export function VideoCard({ v, names }: { v: Video; names: Record<string, string> }) {
  const c = v.creator;
  return (
    <Link className={"tt-vc " + v.platform} href={`/video?id=${v.id}`}>
      <div className="tt-th" style={{ aspectRatio: v.platform === "tiktok" ? "4/3" : "16/9" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {v.thumbnail_url && <img src={v.thumbnail_url} alt="" loading="lazy" />}
        <span className={"tt-pf " + v.platform}>{v.platform === "youtube" ? "▶" : "♪"}</span>
        <span className="tt-pl">▶</span>
        {v.duration_seconds != null && <span className="tt-du">{dur(v.duration_seconds)}</span>}
      </div>
      <div className="tt-vi"><Avatar c={c} />
        <div><h3>{v.title}</h3>
          <p>{c?.public_name} · {v.country_code ? names[v.country_code] ?? v.country_code : "Monde"}</p>
          <p className="tt-src">Source : {v.platform === "youtube" ? "YouTube" : "TikTok"}{c ? ` · ${LISTING_LABEL[c.listing_status]}` : ""}</p>
        </div></div>
    </Link>
  );
}

export function CreatorCard({ c, names }: { c: Creator; names: Record<string, string> }) {
  return (
    <div className="tt-cc"><Avatar c={c} size={56} /><b>{c.public_name}</b>
      <small>@{c.handle} · {c.platform === "youtube" ? "YouTube" : c.platform === "tiktok" ? "TikTok" : "TUBETOP"} · {c.country_code ? names[c.country_code] ?? c.country_code : "Monde"}</small>
      {c.official_subscriber_count != null && <small>{fmt(c.official_subscriber_count)} abonnés {c.platform === "youtube" ? "YouTube" : "TikTok"} (officiel)</small>}
      <small className="tt-badge">{LISTING_LABEL[c.listing_status]}</small>
      <Link className="tt-btn" href={`/creator?h=${encodeURIComponent(c.handle)}`}>Voir le profil</Link></div>
  );
}

export function TubeStyle() {
  return <style>{`
.tt{--bg:#08090D;--card:#12151D;--red:#FF304F;--cy:#20D9F3;--mut:#9aa3b5;--line:#232836;color-scheme:dark;background:var(--bg);color:#fff;min-height:100vh;font:15px/1.45 "Segoe UI",system-ui,-apple-system,Roboto,sans-serif;padding:0 16px 60px;box-sizing:border-box}
.tt *,.tt *::before,.tt *::after{box-sizing:border-box}.tt a{color:inherit;text-decoration:none}
.tt-top{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);margin-bottom:12px}
.tt-logo{font-weight:900;font-style:italic;font-size:24px}.tt-logo b{color:var(--red)}
.tt-btn{display:inline-flex;align-items:center;gap:8px;border:1.5px solid #fff;border-radius:30px;padding:9px 18px;font-weight:700;background:none;color:#fff;cursor:pointer;font:inherit;font-weight:700;white-space:nowrap}
.tt-btn.red{background:var(--red);border-color:var(--red)}
.tt-hero{border-radius:18px;margin:14px 0;padding:30px 24px;border:1px solid var(--line);background:radial-gradient(520px 280px at 88% 35%,rgba(255,48,79,.4),transparent 62%),radial-gradient(420px 260px at 98% 95%,rgba(32,217,243,.3),transparent 60%),linear-gradient(135deg,#0d0f16,#16091a)}
.tt-hero h1{font-size:clamp(22px,3.2vw,34px);line-height:1.15;margin:10px 0 8px;max-width:600px}.tt-hero p{color:#dfe3ee;max-width:520px}
.tt-r{color:var(--red)}.tt-c{color:var(--cy)}
.tt h2{font-size:22px;margin:26px 0 12px;display:flex;justify-content:space-between;align-items:center}
.tt-grid{display:grid;gap:14px;grid-template-columns:repeat(4,1fr)}
@media(max-width:1100px){.tt-grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:800px){.tt-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:420px){.tt-grid{grid-template-columns:1fr}}
.tt-vc{display:block;background:var(--card);border-radius:14px;overflow:hidden;border:1px solid transparent}.tt-vc:hover{border-color:#2d3446}
.tt-th{position:relative;background:#0b0d13;display:flex;align-items:center;justify-content:center}.tt-th img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}
.tt-pf{position:absolute;left:8px;top:8px;min-width:26px;height:20px;border-radius:6px;background:var(--red);font-size:11px;display:flex;align-items:center;justify-content:center;z-index:1}.tt-pf.tiktok{background:#000;border:1px solid var(--cy);color:var(--cy)}
.tt-pl{position:relative;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.4);display:flex;align-items:center;justify-content:center}
.tt-du{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.75);border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700;z-index:1}
.tt-vi{display:flex;gap:10px;padding:10px}.tt-vi h3{font-size:14px;margin:0 0 3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tt-vi p{margin:0;font-size:12px;color:var(--mut)}.tt-vi .tt-src{font-size:11px}
.tt-av{flex:none;border-radius:50%;background:linear-gradient(135deg,#7a1f3a,#14172a);display:flex;align-items:center;justify-content:center;font-weight:700;object-fit:cover}
.tt-cr{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.tt-cc{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.tt-cc small{color:var(--mut)}.tt-badge{color:var(--cy)!important;font-size:11px}
.tt-msg{color:var(--mut);padding:10px 0}
.tt-player{max-width:820px;margin:14px auto}.tt-player iframe{width:100%;border:0;border-radius:14px;background:#000}
.tt-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;margin:14px 0}
.tt-promo{display:flex;flex-direction:column;gap:8px}
.tt-pl-link{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(255,48,79,.5);border-radius:12px;padding:11px 14px;background:linear-gradient(90deg,rgba(255,48,79,.18),transparent)}
.tt-pl-link b{display:block}.tt-pl-link small{color:var(--mut)}.tt-tag{font-size:10px;font-weight:700;letter-spacing:.5px;border:1px solid var(--mut);color:var(--mut);border-radius:6px;padding:1px 6px}
.tt input,.tt select{background:#0b0d13;color:#fff;border:1px solid var(--line);border-radius:8px;padding:10px;font:inherit;max-width:100%}
.tt-form{display:flex;flex-direction:column;gap:10px;max-width:520px}
.tt-st{font-size:12px;border-radius:20px;padding:2px 10px;border:1px solid var(--line)}.tt-st.approved{color:#4ade80;border-color:#4ade80}.tt-st.pending{color:#fbbf24;border-color:#fbbf24}.tt-st.rejected{color:var(--red);border-color:var(--red)}
.tt-foot{margin-top:40px;color:var(--mut);font-size:12px;text-align:center}
`}</style>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="tt"><TubeStyle />
    <div className="tt-top"><Link href="/" className="tt-logo">TUBE<b>TOP</b></Link><span style={{ flex: 1 }} />
      <Link className="tt-btn" href="/dashboard/contenus">Espace créateur</Link></div>
    {children}
    <p className="tt-foot">Contenus référencés depuis les interfaces officielles de YouTube et TikTok, avec leurs lecteurs officiels. Chaque contenu appartient à son créateur ; un référencement n’est pas un partenariat. Les abonnés affichés sont ceux de la plateforme d’origine.</p>
  </div>;
}
