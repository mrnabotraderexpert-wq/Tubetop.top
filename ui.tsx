"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

/* ───────── Icônes (SVG inline, aucune dépendance) ───────── */
const I = { w: 20, h: 20, vb: "0 0 24 24", fill: "currentColor", "aria-hidden": true } as const;
export const IcPlay = ({ s = 20 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>;
export const IcHome = () => <svg width={I.w} height={I.h} viewBox={I.vb} fill={I.fill} aria-hidden="true"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z" /></svg>;
export const IcTrophy = ({ s = 20 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V17h3v2H8v-2h3v-2.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3zm-1 4v1a2 2 0 0 0 1 1.7V7zm12 0h-1v2.7A2 2 0 0 0 18 8z" /></svg>;
export const IcCrown = ({ s = 20 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m2 7 5 4 5-7 5 7 5-4-2 12H4zm3 14h14v2H5z" /></svg>;
export const IcUsers = () => <svg width={I.w} height={I.h} viewBox={I.vb} fill={I.fill} aria-hidden="true"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm8 1a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 13c-3.3 0-7 1.7-7 4v3h14v-3c0-2.3-3.7-4-7-4zm8 .2c-.4 0-.8.1-1.2.1 1.4.9 2.2 2.1 2.2 3.7v3h4v-3c0-1.8-2.5-3.4-5-3.8z" /></svg>;
export const IcUser = () => <svg width={I.w} height={I.h} viewBox={I.vb} fill={I.fill} aria-hidden="true"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5z" /></svg>;
export const IcSearch = () => <svg width={I.w} height={I.h} viewBox={I.vb} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
export const IcChart = () => <svg width={26} height={26} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 14h4v7H3zm7-6h4v13h-4zm7-5h4v18h-4z" /></svg>;
export const IcGift = ({ s = 34 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 7h-2.2A3 3 0 0 0 12 4.6 3 3 0 0 0 6.2 7H4v5h16zM9 7a1 1 0 1 1 1 1H9zm5 1a1 1 0 1 1 1-1v1zM5 13v8h6v-8zm8 0v8h6v-8z" /></svg>;
export const IcClock = ({ s = 34 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>;
export const IcTikTok = ({ s = 18 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 3h-3v12.2a2.8 2.8 0 1 1-2.8-2.8c.3 0 .6 0 .8.1V9.4a5.8 5.8 0 1 0 5 5.7V8.6A7 7 0 0 0 20 10V7a4 4 0 0 1-4-4z" /></svg>;
export const IcCheck = () => <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2b8cff" /><path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const IcShare = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.3-3.2a3 3 0 0 0 0-2l6.3-3.2A3 3 0 1 0 15 7a3 3 0 0 0 .1.8L8.8 11a3 3 0 1 0 0 4.6l6.3 3.2A3 3 0 1 0 18 16z" /></svg>;
export const IcEye = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5C6.5 5 2.4 9 1 12c1.4 3 5.5 7 11 7s9.6-4 11-7c-1.4-3-5.5-7-11-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" /></svg>;
export const IcLike = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 10h4v11H2zm6 11V10l4-8c1.5 0 2.5 1 2.5 2.4L14 9h6a2 2 0 0 1 2 2.4l-1.6 8A2 2 0 0 1 18.4 21z" /></svg>;

export function PlatformBadge({ p }: { p: "youtube" | "tiktok" }) {
  return p === "tiktok"
    ? <span className="tt-pf tiktok"><IcTikTok s={13} />TikTok</span>
    : <span className="tt-pf youtube"><i><IcPlay s={9} /></i>YouTube</span>;
}

/** Logo : couronne dorée + TUBETOP */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Link href="/" className="tt-logo" aria-label="TUBETOP — accueil" style={{ fontSize: size }}>
      <svg className="tt-lg-crown" viewBox="0 0 48 36" aria-hidden="true"><path d="M3 10l9 8 12-14 12 14 9-8-4 22H7z" fill="url(#ttgold)" stroke="#8a5a00" strokeWidth="1.2" strokeLinejoin="round" /><circle cx="3" cy="10" r="2.6" fill="#ffe28a" /><circle cx="24" cy="4" r="2.6" fill="#ffe28a" /><circle cx="45" cy="10" r="2.6" fill="#ffe28a" /></svg>
      <span>TUBE<b>TOP</b></span>
    </Link>
  );
}

export function VideoCard({ v, names }: { v: Video; names?: Record<string, string> }) {
  const c = v.creator; const x = v as any;
  const views = typeof x.views === "number" ? x.views : typeof x.view_count === "number" ? x.view_count : null;
  const likes = typeof x.likes === "number" ? x.likes : typeof x.like_count === "number" ? x.like_count : null;
  return (
    <Link className={"tt-vc " + v.platform} href={`/video?id=${v.id}`}>
      <div className="tt-th" style={{ aspectRatio: v.platform === "tiktok" ? "4/3" : "16/9" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {v.thumbnail_url && <img src={v.thumbnail_url} alt="" loading="lazy" decoding="async" />}
        <PlatformBadge p={v.platform} />
        <span className="tt-pl"><IcPlay s={26} /></span>
        {v.duration_seconds != null && <span className="tt-du">{dur(v.duration_seconds)}</span>}
        <div className="tt-ov"><Avatar c={c} size={30} />
          <div className="tt-ov-t"><b>{c?.public_name ?? "Créateur"}{c?.listing_status === "verified" && <IcCheck />}</b>
            {(views != null || likes != null) && <small>{views != null && <>{fmt(views)} vues</>}{likes != null && <span className="tt-lk"><IcLike />{fmt(likes)}</span>}</small>}
          </div></div>
      </div>
      <div className="tt-vi"><div><h3>{v.title}</h3>
        <p>{v.platform === "youtube" ? "YouTube" : "TikTok"}{c ? ` · ${LISTING_LABEL[c.listing_status]}` : ""}</p>
      </div></div>
    </Link>
  );
}

export function CreatorCard({ c, names }: { c: Creator; names?: Record<string, string> }) {
  return (
    <div className="tt-cc"><Avatar c={c} size={56} /><b>{c.public_name}</b>
      <small>@{c.handle} · {c.platform === "youtube" ? "YouTube" : c.platform === "tiktok" ? "TikTok" : "TUBETOP"}</small>
      {c.official_subscriber_count != null && <small>{fmt(c.official_subscriber_count)} abonnés {c.platform === "youtube" ? "YouTube" : "TikTok"} (officiel)</small>}
      <small className="tt-badge">{LISTING_LABEL[c.listing_status]}</small>
      <Link className="tt-btn" href={`/creator?h=${encodeURIComponent(c.handle)}`}>Voir le profil</Link></div>
  );
}

export function TubeStyle() {
  return <style>{TT_CSS}</style>;
}

/* ───────── Navigation ───────── */
const NAV: [string, string, "home" | "play" | "trophy" | "crown" | "users"][] = [
  ["/", "Accueil", "home"], ["/#videos", "Vidéos", "play"], ["/challenge", "Challenges", "trophy"], ["/#couronnes", "Couronnes", "crown"], ["/resultats", "Résultats", "trophy"], ["/#createurs", "Créateurs", "users"],
];
const NavIc = ({ k }: { k: string }) => k === "home" ? <IcHome /> : k === "play" ? <IcPlay /> : k === "trophy" ? <IcTrophy /> : k === "crown" ? <IcCrown /> : <IcUsers />;

function TopBar() {
  const path = usePathname() ?? "/"; const router = useRouter();
  const [open, setOpen] = useState(false); const [sq, setSq] = useState(false); const [q, setQ] = useState("");
  const on = (h: string) => h === "/" ? path === "/" : h.startsWith("/challenge") ? path.startsWith("/challenge") : h === "/resultats" ? path.startsWith("/resultats") : false;
  function submit(e: FormEvent) { e.preventDefault(); const t = q.trim(); router.push(t ? `/?q=${encodeURIComponent(t)}#videos` : "/#videos"); setOpen(false); setSq(false); }
  return (
    <header className="tt-top">
      <div className="tt-top-in">
        <Logo />
        <nav className="tt-nav" aria-label="Navigation principale">
          {NAV.map(([h, l, k]) => <Link key={h} href={h} className={"tt-nl" + (on(h) ? " on" : "")} aria-current={on(h) ? "page" : undefined}><NavIc k={k} />{l}</Link>)}
        </nav>
        <span style={{ flex: 1 }} />
        <form className={"tt-search" + (sq ? " open" : "")} onSubmit={submit} role="search">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une vidéo ou un créateur" aria-label="Recherche" />
          <button type="button" className="tt-ic" aria-label="Rechercher" onClick={(e) => { if (!sq) { setSq(true); (e.currentTarget.previousSibling as HTMLInputElement)?.focus(); } else submit(e as any); }}><IcSearch /></button>
        </form>
        <Link className="tt-pill tt-hide-m" href="/dashboard/profil">Connexion</Link>
        <Link className="tt-pill red tt-hide-m" href="/challenge">Participer</Link>
        <button className="tt-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><span /><span /><span /></button>
      </div>
      {open && <div className="tt-drawer">
        <form onSubmit={submit} role="search"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" aria-label="Recherche" /></form>
        {NAV.map(([h, l, k]) => <Link key={h} href={h} onClick={() => setOpen(false)} className={"tt-dl" + (on(h) ? " on" : "")}><NavIc k={k} />{l}</Link>)}
        <div className="tt-dr"><Link className="tt-pill" href="/dashboard/profil" onClick={() => setOpen(false)}>Connexion</Link><Link className="tt-pill red" href="/challenge" onClick={() => setOpen(false)}>Participer</Link></div>
      </div>}
    </header>
  );
}

function BottomNav() {
  const path = usePathname() ?? "/";
  const items: [string, string, string, boolean][] = [
    ["/", "Accueil", "home", path === "/"], ["/#videos", "Vidéos", "play", false], ["/challenge", "Challenges", "trophy", path.startsWith("/challenge")],
    ["/#couronnes", "Couronnes", "crown", false], ["/dashboard/profil", "Compte", "user", path.startsWith("/dashboard")],
  ];
  return <nav className="tt-bn" aria-label="Navigation mobile">{items.map(([h, l, k, a]) => <Link key={h} href={h} className={a ? "on" : ""} aria-current={a ? "page" : undefined}>{k === "user" ? <IcUser /> : <NavIc k={k} />}<span>{l}</span></Link>)}</nav>;
}

export function AdminNav({ active }: { active: string }) {
  const items: [string, string][] = [["/admin", "Vue d’ensemble"], ["/admin/challenges", "Challenges"], ["/admin/contenu", "Contenu"], ["/admin/couronnes", "Couronnes et paiements"], ["/admin/demandes", "Demandes"]];
  return <nav className="tt-adnav">{items.map(([h, l]) => <Link key={h} href={h} className={"tt-chip" + (active === h ? " on" : "")}>{l}</Link>)}</nav>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="tt"><TubeStyle />
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs><linearGradient id="ttgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b0" /><stop offset=".45" stopColor="#f5c542" /><stop offset="1" stopColor="#c98a0a" /></linearGradient></defs></svg>
    <TopBar />
    <main className="tt-main">{children}
      <p className="tt-foot">Contenus référencés depuis les interfaces officielles de YouTube et TikTok, avec leurs lecteurs officiels. Chaque contenu appartient à son créateur ; un référencement n’est pas un partenariat. Les abonnés affichés sont ceux de la plateforme d’origine.</p>
      <p className="tt-foot"><a href="/confidentialite/">Politique de confidentialité</a> · <a href="/conditions/">Conditions d’utilisation</a> · <a href="/lancer-un-defi/">Lancer un défi</a> · <a href="/sponsoriser/">Sponsoriser</a></p>
    </main>
    <BottomNav />
  </div>;
}

/* ───────── Thème TUBETOP : bleu nuit, bleu électrique, or, rouge ───────── */
const TT_CSS = `
.tt{--bg:#030814;--bg2:#071230;--card:#0a1432;--red:#ff1f3d;--cy:#3da0ff;--blue:#1d6bff;--gold:#f5c542;--gold2:#ffe28a;--mut:#9fb0d0;--line:rgba(70,130,255,.28);--glow:0 0 0 1px rgba(61,160,255,.35),0 0 26px rgba(29,107,255,.28);
color-scheme:dark;color:#fff;min-height:100vh;font:15px/1.45 "Segoe UI",system-ui,-apple-system,Roboto,sans-serif;-webkit-font-smoothing:antialiased;
background:radial-gradient(1100px 560px at 85% -6%,rgba(29,107,255,.30),transparent 62%),radial-gradient(800px 480px at -8% 10%,rgba(29,107,255,.16),transparent 60%),linear-gradient(180deg,#030814,#040b1d 40%,#030814);overflow-x:hidden}
.tt *,.tt *::before,.tt *::after{box-sizing:border-box}.tt a{color:inherit;text-decoration:none}
.tt-main{max-width:1240px;margin:0 auto;padding:0 18px 70px}
.tt :focus-visible{outline:2px solid var(--gold);outline-offset:2px}

/* en-tête */
.tt-top{position:sticky;top:0;z-index:40;background:rgba(3,8,20,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line);padding-top:env(safe-area-inset-top,0px)}
.tt-top-in{max-width:1240px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:10px 18px}
.tt-logo{display:inline-flex;align-items:center;gap:8px;font-weight:900;letter-spacing:-.5px;line-height:1;white-space:nowrap}
.tt-logo b{color:var(--gold);font-weight:900}.tt-lg-crown{width:1.45em;height:auto;filter:drop-shadow(0 0 8px rgba(245,197,66,.6))}
.tt-nav{display:flex;gap:4px;margin-left:10px}
.tt-nl{display:inline-flex;align-items:center;gap:7px;padding:10px 12px;font-weight:600;font-size:14px;color:#e8eeff;border-bottom:2px solid transparent;border-radius:6px}
.tt-nl svg{color:var(--cy)}.tt-nl:hover{background:rgba(61,160,255,.1)}.tt-nl.on{color:#ff5a6e;border-bottom-color:var(--red)}.tt-nl.on svg{color:#ff5a6e}
.tt-pill{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 20px;border-radius:999px;border:1.5px solid rgba(255,255,255,.7);font-weight:700;font-size:14px;white-space:nowrap;background:transparent;color:#fff;cursor:pointer;transition:filter .2s,box-shadow .2s}
.tt-pill:hover{box-shadow:var(--glow)}.tt-pill.red{background:linear-gradient(180deg,#ff3a55,#e0102f);border-color:transparent;box-shadow:0 4px 18px rgba(255,31,61,.4)}
.tt-search{display:flex;align-items:center;border-radius:999px;border:1px solid transparent;transition:border-color .2s}
.tt-search input{width:0;padding:0;border:0;background:transparent;color:#fff;outline:0;font:inherit;min-height:0!important;transition:width .25s}
.tt-search.open{border-color:var(--line);background:rgba(10,20,50,.8)}.tt-search.open input{width:230px;padding:0 6px 0 16px!important;box-shadow:none!important}
.tt-ic{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:rgba(10,20,50,.8);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.tt-search.open .tt-ic{border:0;background:none}
.tt-burger{display:none;width:44px;height:44px;border:0;background:none;flex-direction:column;justify-content:center;align-items:center;gap:5px;cursor:pointer}
.tt-burger span{width:22px;height:2.5px;border-radius:2px;background:#fff}
.tt-drawer{border-top:1px solid var(--line);background:#050d24;padding:12px 18px 16px;display:flex;flex-direction:column;gap:4px}
.tt-drawer input{width:100%;margin-bottom:6px}
.tt-dl{display:flex;align-items:center;gap:12px;padding:13px 10px;border-radius:12px;font-weight:600}.tt-dl svg{color:var(--cy)}.tt-dl.on{background:rgba(255,31,61,.14);color:#ff7b8b}
.tt-dr{display:flex;gap:10px;margin-top:8px}.tt-dr .tt-pill{flex:1}

/* menu bas mobile */
.tt-bn{display:none}

/* boutons génériques (toutes pages) */
.tt-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 18px;border-radius:12px;border:1px solid var(--line);background:rgba(61,160,255,.08);color:#fff;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .2s,border-color .2s}
.tt-btn:hover{border-color:var(--cy);box-shadow:var(--glow)}.tt-btn:active{transform:translateY(1px)}
.tt-btn.red{background:linear-gradient(180deg,#ff3a55,#e0102f);border-color:transparent;box-shadow:0 6px 22px rgba(255,31,61,.38)}
.tt-btn.red:hover{filter:brightness(1.08);box-shadow:0 8px 30px rgba(255,31,61,.5)}
.tt-btn.gold{border:1.5px solid var(--gold);color:var(--gold2);background:rgba(245,197,66,.06)}.tt-btn.gold:hover{border-color:var(--gold2);box-shadow:0 0 22px rgba(245,197,66,.35)}
.tt-btn:disabled{opacity:.5;cursor:not-allowed;transform:none;box-shadow:none}

/* titres / blocs */
.tt h1{line-height:1.12}.tt h2{font-size:21px;margin:30px 0 14px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.tt-r{color:var(--red)}.tt-c{color:var(--cy)}.tt-gold{color:var(--gold)}
.tt-msg{color:var(--mut);padding:10px 0}
.tt-box,.tt-cc,.tt-tile{background:linear-gradient(180deg,rgba(20,40,95,.5),rgba(8,16,42,.7));border:1px solid var(--line);border-radius:18px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.02)}
.tt-box{padding:16px;margin:14px 0}.tt-cc{padding:16px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}.tt-cc small{color:var(--mut)}
.tt-badge{color:var(--cy)!important;font-size:11px}
.tt-tile{padding:14px}.tt-tile b{display:block;font-size:26px;line-height:1.1}.tt-tile span{color:var(--mut);font-size:12px;letter-spacing:.04em;text-transform:uppercase}
.tt-hero{border-radius:22px;margin:16px 0;padding:28px 24px;border:1px solid var(--line);background:radial-gradient(520px 280px at 90% 30%,rgba(29,107,255,.4),transparent 62%),linear-gradient(135deg,#071230,#050b20);box-shadow:var(--glow)}
.tt-hero h1{font-size:clamp(22px,3.4vw,34px);margin:10px 0 8px;max-width:640px}.tt-hero p{color:#dbe6ff;max-width:560px}

/* grilles + cartes vidéo */
.tt-grid{display:grid;gap:16px;grid-template-columns:repeat(4,1fr)}
.tt-cr{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(190px,1fr))}
.tt-vc{display:block;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,rgba(20,40,95,.5),rgba(8,16,42,.8));border:1px solid var(--line);transition:transform .2s,box-shadow .2s,border-color .2s}
.tt-vc:hover{transform:translateY(-2px);border-color:var(--cy);box-shadow:var(--glow)}
.tt-th{position:relative;background:#050b20;display:flex;align-items:center;justify-content:center;overflow:hidden}.tt-th img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}
.tt-th::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(2,6,18,.88))}
.tt-pf{position:absolute;right:8px;top:8px;z-index:2;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:7px;font-size:12px;font-weight:700;background:rgba(0,0,0,.72);border:1px solid rgba(255,255,255,.22);color:#fff}
.tt-pf.youtube i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:13px;border-radius:4px;background:#ff0000}
.tt-pl{position:relative;z-index:2;width:54px;height:54px;border-radius:50%;background:rgba(0,0,0,.45);border:2.5px solid rgba(255,255,255,.9);display:flex;align-items:center;justify-content:center;backdrop-filter:blur(2px)}
.tt-du{position:absolute;right:8px;bottom:50px;z-index:2;background:rgba(0,0,0,.75);border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700}
.tt-ov{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;gap:9px;align-items:center;padding:10px}
.tt-ov-t{min-width:0}.tt-ov-t b{display:flex;align-items:center;gap:5px;font-size:14px;overflow:hidden;white-space:nowrap}.tt-ov-t small{display:flex;gap:12px;color:#dbe6ff;font-size:12px}
.tt-lk{display:inline-flex;align-items:center;gap:4px}
.tt-vi{padding:10px 12px 12px}.tt-vi h3{font-size:14px;margin:0 0 3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tt-vi p{margin:0;font-size:12px;color:var(--mut)}
.tt-av{flex:none;border-radius:50%;background:linear-gradient(135deg,#1d4fd0,#0a1a4a);border:2px solid rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;font-weight:700;object-fit:cover}

/* lecteur / formulaires / états */
.tt-player{max-width:820px;margin:14px auto}.tt-player iframe{width:100%;border:0;border-radius:16px;background:#000}
.tt-promo{display:flex;flex-direction:column;gap:8px}
.tt-pl-link{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(245,197,66,.5);border-radius:12px;padding:11px 14px;background:linear-gradient(90deg,rgba(245,197,66,.14),transparent)}
.tt-pl-link b{display:block}.tt-pl-link small{color:var(--mut)}.tt-tag{font-size:10px;font-weight:700;letter-spacing:.5px;border:1px solid var(--mut);color:var(--mut);border-radius:6px;padding:1px 6px}
.tt input,.tt select,.tt textarea{min-height:44px;background:rgba(5,12,34,.95);color:#fff;border:1px solid var(--line);border-radius:12px;padding:11px 14px;font:inherit;max-width:100%;transition:border-color .2s,box-shadow .2s}
.tt input[type=checkbox]{min-height:0;width:auto}
.tt-form{display:flex;flex-direction:column;gap:10px;max-width:520px}.tt-form input,.tt-form select,.tt-form textarea{width:100%}.tt-form label{display:flex;flex-direction:column;gap:6px}
.tt input:focus,.tt select:focus,.tt textarea:focus{outline:0;border-color:var(--cy);box-shadow:0 0 0 3px rgba(61,160,255,.22)}
.tt ::placeholder{color:#6b7fa6}
.tt-st{font-size:11px;border-radius:20px;padding:4px 10px;border:1px solid var(--line);font-weight:600;letter-spacing:.04em;text-transform:uppercase}.tt-st.approved{color:#4ade80;border-color:#4ade80}.tt-st.pending{color:#fbbf24;border-color:#fbbf24}.tt-st.rejected{color:var(--red);border-color:var(--red)}
.tt summary{cursor:pointer;color:var(--cy);font-weight:600;padding:6px 0}
.tt-adnav{display:flex;gap:8px;overflow-x:auto;padding:12px 0 10px}
.tt-chip{flex:none;border:1px solid var(--line);border-radius:999px;padding:8px 16px;font-size:13px;font-weight:600;background:rgba(61,160,255,.06);transition:border-color .2s}
.tt-chip:hover{border-color:var(--cy)}.tt-chip.on{background:linear-gradient(180deg,#ff3a55,#e0102f);border-color:transparent}
.tt-foot{margin-top:44px;color:var(--mut);font-size:12px;text-align:center}


/* styles partagés : challenge, couronnes, classements */
.ch-hero{border:1.5px solid #2ea8ff!important;box-shadow:0 0 0 1px rgba(46,168,255,.3),0 0 34px rgba(46,168,255,.25)}
.ch-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.1em;padding:3px 10px;border-radius:999px;color:#031a3d;background:linear-gradient(90deg,#9fd8ff,#3da0ff)}
.ch-cd{display:flex;gap:8px;margin:10px 0;flex-wrap:wrap}.ch-cd div{min-width:58px;text-align:center;padding:8px;border-radius:12px;background:rgba(61,160,255,.1);border:1px solid var(--line)}
.ch-cd b{display:block;font-size:22px;line-height:1.1}.ch-cd span{font-size:10px;color:var(--mut);text-transform:uppercase;letter-spacing:.08em}
.crown-card{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:18px;border:1px solid var(--gold);background:linear-gradient(135deg,rgba(245,197,66,.18),rgba(29,107,255,.12) 70%);box-shadow:0 0 24px rgba(245,197,66,.22);position:relative;overflow:hidden;margin-bottom:10px}
.crown-wrap{position:relative;padding-top:34px;flex:none}.crown-ico{position:absolute;top:-4px;left:50%;width:54px;height:auto;mix-blend-mode:screen;transform:translateX(-50%);filter:drop-shadow(0 0 8px rgba(245,197,66,.85))}
.crown-ring{display:inline-block;border-radius:50%;box-shadow:0 0 0 3px var(--gold),0 0 18px rgba(245,197,66,.65)}
.crown-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.08em;padding:3px 9px;border-radius:999px;color:#2a1d00;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
.rk-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.07)}
.rk-n{flex:none;width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;background:rgba(61,160,255,.25);color:#cfe3ff}
.rk-n.top{background:linear-gradient(135deg,#ffe28a,#e0a81c);color:#2a1d00}
.rk-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px}.rk-bar>i{display:block;height:100%;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
/* finitions professionnelles (v2) */
.tt{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}
.tt img{max-width:100%}
.tt-th::after{pointer-events:none}
.tt h1,.tt h2,.tt h3{letter-spacing:-.015em;text-wrap:balance}
.tt p{text-wrap:pretty}
.tt ::selection{background:rgba(61,160,255,.4);color:#fff}
.tt-top{box-shadow:0 8px 30px rgba(0,0,0,.25)}
.tt-pill:active{transform:translateY(1px)}
.tt-pill.red:hover{filter:brightness(1.08)}
.tt-box,.tt-tile{transition:border-color .2s,box-shadow .2s}
.tt-box:hover,.tt-tile:hover{border-color:rgba(61,160,255,.5)}
.tt-vc:focus-within{border-color:var(--cy);box-shadow:var(--glow)}
.tt-adnav{scrollbar-width:thin}
.tt-foot{max-width:780px;margin-left:auto;margin-right:auto;line-height:1.65}
.tt-foot a{color:#c6d4f0;text-decoration:underline;text-decoration-color:rgba(159,176,208,.4);text-underline-offset:3px}
.tt-foot a:hover{color:#fff;text-decoration-color:var(--cy)}
.tt-foot+.tt-foot{margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
@media(max-width:1100px){.tt-grid{grid-template-columns:repeat(3,1fr)}.tt-nl{padding:10px 8px;font-size:13px}.tt-nl svg{display:none}}
@media(max-width:900px){
  .tt-nav,.tt-hide-m{display:none}.tt-burger{display:flex}.tt-search.open input{width:150px}
  .tt-grid{grid-template-columns:repeat(2,1fr)}
  .tt-main{padding:0 14px calc(86px + env(safe-area-inset-bottom,0px))}
  .tt-top-in{padding:8px 14px}
  .tt-bn{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:45;background:rgba(3,8,20,.95);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px))}
  .tt-bn a{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;color:#9fb0d0;font-size:11px;font-weight:600;min-height:48px;justify-content:center}
  .tt-bn a.on{color:#ff4560}.tt-bn svg{width:22px;height:22px}
}
@media(max-width:520px){.tt-grid{grid-template-columns:1fr}.tt h2{font-size:19px}.tt-hero{padding:22px 16px}}
@media(prefers-reduced-motion:reduce){.tt *,.tt *::before,.tt *::after{animation:none!important;transition:none!important}}
`;
