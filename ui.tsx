"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { usePathname, useRouter } from "next/navigation";
import type { Creator, Video } from "@/lib/catalog";

const WA_HELP = "https://wa.me/22360872045?text=" + encodeURIComponent("Bonjour, j'ai besoin d'aide sur TUBETOP.");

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

/* Envoi d'une image (réduite à 1280 px, JPEG) vers le stockage Supabase */
async function shrinkImage(f: File): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try {
    const img: HTMLImageElement = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const k = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("blob"))), "image/jpeg", 0.82));
  } finally { URL.revokeObjectURL(url); }
}
export function ImageUpload({ bucket = "tubetop-banners", value, onChange, label = "Ajouter une image" }: { bucket?: "tubetop-banners" | "tubetop-sponsors"; value: string; onChange: (url: string) => void; label?: string }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setErr("Image JPEG, PNG ou WebP uniquement."); return; }
    setBusy(true); setErr("");
    try {
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id; if (!uid) throw new Error("login");
      const blob = await shrinkImage(f);
      const path = `${uid}/img-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      onChange(supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl);
    } catch { setErr("Envoi impossible : reconnectez-vous ou choisissez une image plus légère."); }
    setBusy(false);
  }
  return (
    <div className="tt-up">
      {value && <div className="tt-up-pv">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={value} alt="" /><button type="button" className="tt-btn" onClick={() => onChange("")}>Retirer l’image</button></div>}
      <label className="tt-btn">{busy ? "Envoi…" : value ? "Changer l’image" : label}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} disabled={busy} /></label>
      {err && <small className="tt-msg" style={{ margin: 0 }}>{err}</small>}
    </div>
  );
}

/* Sélecteur de catégorie d'un challenge, avec bouton + pour en ajouter une */
type Cat = { id: string; name: string };
const CAT_ERR: Record<string, string> = {
  login_required: "Connectez-vous pour ajouter une catégorie.",
  bad_category: "Nom invalide : 2 à 30 caractères (lettres, chiffres, espaces, - & /).",
  category_limit: "Limite atteinte : 3 nouvelles catégories par 24 heures.",
  category_full: "Le nombre maximal de catégories personnalisées est atteint.",
  category_disabled: "Cette catégorie n’est pas disponible.",
};
export function CategoryPicker({ value, onChange, canAdd = true }: { value: string; onChange: (id: string) => void; canAdd?: boolean }) {
  const [cats, setCats] = useState<Cat[]>([]); const [adding, setAdding] = useState(false);
  const [name, setName] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function load() {
    const { data } = await supabase.from("challenge_categories").select("id,name").eq("is_active", true).order("sort_order").order("name");
    setCats((data ?? []) as Cat[]);
  }
  useEffect(() => { load(); }, []);
  async function add() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("tubetop_add_challenge_category", { p_name: name });
    setBusy(false);
    if (error) { const k = Object.keys(CAT_ERR).find((x) => error.message.includes(x)); setMsg(k ? CAT_ERR[k] : "Ajout impossible pour le moment."); return; }
    await load(); onChange(String(data)); setName(""); setAdding(false);
  }
  return (
    <div className="tt-cat-pick">
      <div className="tt-cats" role="radiogroup" aria-label="Catégorie">
        {cats.map((c) => <button type="button" key={c.id} role="radio" aria-checked={value === c.id} className={"tt-chip" + (value === c.id ? " on" : "")} onClick={() => onChange(c.id)}>{c.name}</button>)}
        {canAdd && <button type="button" className={"tt-chip tt-cat-plus" + (adding ? " on" : "")} aria-label="Ajouter une catégorie" aria-expanded={adding} onClick={() => { setAdding(!adding); setMsg(""); }}>+</button>}
      </div>
      {adding && (
        <div className="tt-cat-add">
          <input autoFocus placeholder="Nouvelle catégorie (ex. Poésie)" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && name.trim().length >= 2 && !busy) add(); }} />
          <button type="button" className="tt-btn red" disabled={busy || name.trim().length < 2} onClick={add}>{busy ? "Ajout…" : "Ajouter"}</button>
          <button type="button" className="tt-btn" onClick={() => { setAdding(false); setName(""); setMsg(""); }}>Annuler</button>
        </div>
      )}
      {msg && <small className="tt-msg" style={{ margin: 0 }}>{msg}</small>}
    </div>
  );
}

/* Notifications dans le site (paiement confirmé, défi publié, participation validée, gain) */
export function NotifBell({ onNavigate }: { onNavigate?: () => void }) {
  const [rows, setRows] = useState<{ id: string; title: string; body: string | null; read_at: string | null; created_at: string }[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let off = false;
    const load = async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) { if (!off) setRows([]); return; }
      const { data } = await supabase.from("notifications").select("id,title,body,read_at,created_at").order("created_at", { ascending: false }).limit(10);
      if (!off) setRows((data ?? []) as typeof rows);
    };
    load(); const t = setInterval(load, 60000);
    return () => { off = true; clearInterval(t); };
  }, []);
  if (!rows.length) return null;
  const unread = rows.filter((r) => !r.read_at).length;
  async function toggle() {
    const next = !open; setOpen(next);
    if (next && unread) {
      await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
      setRows((rs) => rs.map((r) => ({ ...r, read_at: r.read_at ?? new Date().toISOString() })));
    }
    onNavigate?.();
  }
  return (
    <div className="tt-notif">
      <button className="tt-btn" onClick={toggle} aria-expanded={open}>Notifications{unread ? ` (${unread})` : ""}</button>
      {open && <ul>{rows.map((r) => <li key={r.id}><b>{r.title}</b>{r.body ? <span>{r.body}</span> : null}<small>{ago(r.created_at)}</small></li>)}</ul>}
    </div>
  );
}

/* Alertes de croissance suspecte (administrateur) */
export function GrowthAlerts() {
  const [rows, setRows] = useState<{ external_id: string; title: string | null; views_gain: number; likes_gain: number; shares_gain: number; current_views: number; suspect: boolean }[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("tubetop_growth_alerts", { p_hours: 24 });
      if (error) setMsg(error.message); else setRows((data ?? []) as typeof rows);
    })();
  }, []);
  return (
    <div className="tt-box">
      <b>Croissance TikTok sur 24 h (anti-triche)</b>
      <small style={{ color: "var(--mut)", display: "block", margin: "4px 0 8px" }}>Les vidéos marquées « Suspect » dépassent le seuil de vues gagnées en 24 h (réglage score.alert_views). Vérifiez-les avant de verser un gain.</small>
      {msg && <p className="tt-msg">{msg}</p>}
      {rows && rows.length === 0 && <small style={{ color: "var(--mut)" }}>Aucune hausse à signaler.</small>}
      {(rows ?? []).map((r) => (
        <p key={r.external_id} style={{ margin: "6px 0", fontSize: 13 }}>
          {r.suspect ? <b style={{ color: "var(--red)" }}>Suspect · </b> : null}{r.title || r.external_id} — +{fmt(Number(r.views_gain))} vues, +{fmt(Number(r.likes_gain))} j’aime, +{fmt(Number(r.shares_gain))} partages (total {fmt(Number(r.current_views))} vues)
        </p>
      ))}
    </div>
  );
}

/* Panneau d'affichage des données TikTok officielles (vues, j'aime, commentaires, partages) */
type TTS = { views: number; likes: number; comments: number; shares: number; synced_at: string | null };
function ago(iso: string | null) {
  if (!iso) return "";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 2) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return `il y a ${Math.round(m / 1440)} j`;
}
export function TTPanel({ s, mini = false }: { s: TTS; mini?: boolean }) {
  if (mini) {
    return (
      <div className="tt-ttp mini" aria-label="Données TikTok">
        <span className="tt-ttp-src"><i />TikTok</span>
        <span className="v"><IcEye /><b>{fmt(s.views)}</b></span>
        <span className="l"><IcLike /><b>{fmt(s.likes)}</b></span>
        <span className="s"><IcShare /><b>{fmt(s.shares)}</b></span>
      </div>
    );
  }
  const cells: [string, string, number][] = [["VUES", "v", s.views], ["J’AIME", "l", s.likes], ["COMMENTAIRES", "c", s.comments], ["PARTAGES", "s", s.shares]];
  return (
    <section className="tt-ttp" aria-label="Données TikTok officielles">
      <header><span className="tt-ttp-src"><i />DONNÉES TIKTOK</span><small>{s.synced_at ? `Actualisé ${ago(s.synced_at)}` : ""}</small></header>
      <div className="tt-ttp-grid">
        {cells.map(([lab, k, n]) => <div key={k} className={"cell " + k}><small>{lab}</small><b>{fmt(n)}</b></div>)}
      </div>
    </section>
  );
}

export function VideoCard({ v, names }: { v: Video; names?: Record<string, string> }) {
  const c = v.creator; const x = v as any;
  const views = x.tt ? x.tt.views : typeof x.views === "number" ? x.views : typeof x.view_count === "number" ? x.view_count : null;
  const likes = x.tt ? x.tt.likes : typeof x.likes === "number" ? x.likes : typeof x.like_count === "number" ? x.like_count : null;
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
        {x.tt && <TTPanel s={x.tt} mini />}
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
        <NotifBell />
        <Link href="/lancer-un-defi" onClick={() => setOpen(false)} className="tt-launch-btn" style={{ margin: "8px 0 4px" }}><span>Lancer mon défi</span></Link>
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

/* Publicité gérée par l'admin (table advertisements) — distincte du sponsoring (logos « Partenaires », cagnottes de défis).
   Toujours marquée « Publicité » ; masquée s'il n'y en a aucune en ligne (la sécurité de la table ne renvoie que les pubs actives dans leurs dates). */
type Ad = { id: string; title: string; image_url: string | null; target_url: string };
export type AdPlacement = "home_banner" | "feed_inline" | "category_banner" | "creator_dashboard";
export function AdSlot({ placement }: { placement: AdPlacement }) {
  const [ads, setAds] = useState<Ad[]>([]); const [i, setI] = useState(0);
  useEffect(() => {
    supabase.from("advertisements").select("id,title,image_url,target_url").eq("placement", placement).eq("status", "active").order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => setAds((data ?? []) as Ad[]));
  }, [placement]);
  useEffect(() => {
    if (ads.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % ads.length), 8000);
    return () => clearInterval(t);
  }, [ads.length]);
  const ad = ads[i % (ads.length || 1)];
  if (!ad) return null;
  return (
    <aside className="tt-ad" aria-label="Publicité">
      <a href={ad.target_url} target="_blank" rel="sponsored noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ad.image_url && <img src={ad.image_url} alt={ad.title} loading="lazy" />}
        <span className="tt-ad-t">{ad.title}</span>
      </a>
      <span className="tt-ad-lbl">Publicité</span>
    </aside>
  );
}

export function AdminNav({ active }: { active: string }) {
  const items: [string, string][] = [["/admin", "Vue d’ensemble"], ["/admin/challenges", "Challenges"], ["/admin/contenu", "Contenu"], ["/admin/couronnes", "Couronnes et paiements"], ["/admin/demandes", "Demandes"], ["/admin/publicites", "Publicités"]];
  return <nav className="tt-adnav">{items.map(([h, l]) => <Link key={h} href={h} className={"tt-chip" + (active === h ? " on" : "")}>{l}</Link>)}</nav>;
}

/* Lumière holographique : le bord des panneaux suit le doigt / le curseur */
function HoloPointer() {
  useEffect(() => {
    // Appareils modestes : effets allégés (fond fixe, pas de flou)
    const nav = navigator as Navigator & { deviceMemory?: number };
    if ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 2)) document.querySelector(".tt")?.classList.add("lite");
    const on = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(".tt-vc,.tt-box,.tt-tile,.tt-hero,.tt-cc") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", on, { passive: true });
    return () => document.removeEventListener("pointermove", on);
  }, []);
  return null;
}

/* Bandeau défilant des partenaires (sponsors actifs de crown_sponsors ; masqué s'il n'y en a aucun) */
type Partner = { id: string; name: string; logo_url: string | null; link_url: string | null };
export function PartnersMarquee() {
  const [list, setList] = useState<Partner[]>([]);
  useEffect(() => {
    supabase.from("crown_sponsors").select("id,name,logo_url,link_url").eq("is_active", true).order("sort_order").order("created_at")
      .then(({ data }) => setList((data ?? []) as Partner[]));
  }, []);
  if (list.length === 0) return null;
  const reps = Math.max(1, Math.ceil(8 / list.length));
  const set = Array.from({ length: reps }, () => list).flat();
  const dur = Math.max(20, set.length * 4);
  const items = (hidden: boolean) => set.map((p, i) => {
    const inner = p.logo_url ? <img src={p.logo_url} alt={hidden ? "" : p.name} loading="lazy" /> : <b>{p.name}</b>;
    return p.link_url
      ? <a key={(hidden ? "b" : "a") + i} className="tt-pm-i" href={p.link_url} target="_blank" rel="sponsored noopener noreferrer"
          aria-label={hidden ? undefined : `${p.name} (partenaire)`} tabIndex={hidden ? -1 : undefined}>{inner}</a>
      : <span key={(hidden ? "b" : "a") + i} className="tt-pm-i" aria-label={hidden ? undefined : `${p.name} (partenaire)`}>{inner}</span>;
  });
  return (
    <section className="tt-pm" aria-label="Nos partenaires">
      <span className="tt-pm-lbl">Partenaires</span>
      <div className="tt-pm-view">
        <div className="tt-pm-track" style={{ animationDuration: `${dur}s` }}>
          <div className="tt-pm-set">{items(false)}</div>
          <div className="tt-pm-set" aria-hidden="true">{items(true)}</div>
        </div>
      </div>
    </section>
  );
}

// Actualisation automatique des statistiques : à chaque visite (au plus une fois toutes les 10 min par navigateur, puis toutes les 10 min
// tant que le site reste ouvert), le site demande aux fonctions TikTok d'actualiser quelques participants dont les chiffres sont périmés.
// Aucune dépendance à la tâche planifiée : les chiffres restent à jour tant que le site reçoit des visites.
function AutoStats() {
  useEffect(() => {
    const KEY = "tt-auto-stats", GAP = 10 * 60000;
    const run = async () => {
      if (document.visibilityState === "hidden") return;
      try { if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) < GAP) return; localStorage.setItem(KEY, String(Date.now())); } catch { /* stockage indisponible : on continue */ }
      await Promise.allSettled([
        supabase.functions.invoke("tiktok-sync", { body: { action: "touch" } }),
        supabase.functions.invoke("tiktok-link-stats", { body: { action: "touch" } }),
      ]);
    };
    const first = setTimeout(run, 4000);
    const t = setInterval(run, GAP);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  return null;
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="tt"><TubeStyle /><HoloPointer />
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs><linearGradient id="ttgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b0" /><stop offset=".45" stopColor="#f5c542" /><stop offset="1" stopColor="#c98a0a" /></linearGradient></defs></svg>
    <TopBar />
    <PartnersMarquee />
    <main className="tt-main">{children}
      <p className="tt-foot">Contenus référencés depuis les interfaces officielles de YouTube et TikTok, avec leurs lecteurs officiels. Chaque contenu appartient à son créateur ; un référencement n’est pas un partenariat. Les abonnés affichés sont ceux de la plateforme d’origine.</p>
      <p className="tt-foot"><a href="/confidentialite/">Politique de confidentialité</a> · <a href="/conditions/">Conditions d’utilisation</a> · <a href="/lancer-un-defi/">Lancer un défi</a> · <a href="/sponsoriser/">Sponsoriser</a> · <a href={WA_HELP} target="_blank" rel="noopener noreferrer">Aide WhatsApp</a></p>
      <a href={WA_HELP} target="_blank" rel="noopener noreferrer" aria-label="Assistance TUBETOP sur WhatsApp" className="tt-wa">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/wa-assistance.png" alt="TUBETOP Assistance WhatsApp 24/7" width={76} height={76} /></a>
    </main>
    <BottomNav />
    <AutoStats />
  </div>;
}

/* Saisie propre de la référence d'un versement (remplace la fenêtre prompt) */
export function PayRef({ onConfirm, label = "Marquer payé" }: { onConfirm: (ref: string) => void; label?: string }) {
  const [open, setOpen] = useState(false); const [v, setV] = useState("");
  if (!open) return <button className="tt-btn red" onClick={() => setOpen(true)}>{label}</button>;
  const ok = v.trim().length >= 4;
  return (
    <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      <input autoFocus placeholder="Référence du transfert" maxLength={200} value={v} onChange={(e) => setV(e.target.value)} style={{ minWidth: 180 }} />
      <button className="tt-btn red" disabled={!ok} onClick={() => { onConfirm(v.trim()); setOpen(false); setV(""); }}>Confirmer</button>
      <button className="tt-btn" onClick={() => { setOpen(false); setV(""); }}>Annuler</button>
    </span>
  );
}

/* Bandeau « Lancer mon défi » : bien visible en haut de page (design futuriste) */
export function LaunchCta({ compact = false }: { compact?: boolean }) {
  return (
    <section className={"tt-launch" + (compact ? " compact" : "")} aria-label="Lancer mon défi">
      <i className="tt-launch-grid" aria-hidden="true" />
      <i className="tt-launch-corner tl" aria-hidden="true" /><i className="tt-launch-corner br" aria-hidden="true" />
      <div className="tt-launch-txt">
        <span className="tt-launch-tag"><b /> NOUVEAU · CRÉATEURS</span>
        <h3>Lancez votre propre défi</h3>
        {!compact && <p>Fixez les frais, invitez la communauté et touchez <b>20 %</b> de chaque participation. Votre défi est publié automatiquement après le paiement.</p>}
      </div>
      <div className="tt-launch-act">
        <Link href="/lancer-un-defi" className="tt-launch-btn">
          <span>Lancer mon défi</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
        {!compact && <Link href="/sponsoriser" className="tt-launch-sub">Sponsoriser un défi</Link>}
      </div>
    </section>
  );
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
.tt-nl svg{color:var(--cy)}.tt-nl:hover{background:rgba(61,160,255,.1)}.tt-nl.on{color:#ffd66b;border-bottom-color:#ffc21a}.tt-nl.on svg{color:#ffd66b}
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
.tt-pm{display:flex;align-items:center;gap:10px;max-width:1100px;margin:8px auto 0;padding:6px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.04)}
.tt-pm-lbl{flex:none;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.tt-pm-view{flex:1;min-width:0;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.tt-pm-track{display:flex;width:max-content;animation:tt-pm-scroll 30s linear infinite}
.tt-pm-view:hover .tt-pm-track,.tt-pm-view:focus-within .tt-pm-track{animation-play-state:paused}
.tt-pm-set{display:flex;align-items:center;gap:10px;padding-right:10px}
.tt-pm-i{display:inline-flex;align-items:center;justify-content:center;flex:none;background:#fff;border-radius:8px;padding:4px 12px;min-height:34px;color:#111;font-size:13px}
.tt-pm-i img{display:block;height:22px;width:auto;max-width:110px;object-fit:contain;filter:grayscale(1);opacity:.85}.tt-pm-i:hover img{filter:none;opacity:1}
@keyframes tt-pm-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.tt-pm-track{animation:none}.tt-pm-view{overflow-x:auto;-webkit-mask-image:none;mask-image:none}.tt-pm-set[aria-hidden="true"]{display:none}}
.tt-ad{position:relative;max-width:1100px;margin:12px auto;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:rgba(255,255,255,.04)}
.tt-ad a{display:block;color:inherit;text-decoration:none}
.tt-ad img{display:block;width:100%;max-height:190px;object-fit:cover}
.tt-ad-t{display:block;padding:10px 14px;font-weight:700;font-size:14px}
.tt-ad-lbl{position:absolute;top:8px;left:8px;background:rgba(0,0,0,.7);color:#fff;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;border-radius:999px}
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
/* Bandeau Lancer mon défi */
.tt-launch{position:relative;overflow:hidden;isolation:isolate;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;margin:14px 0;padding:20px 20px 20px 22px;border-radius:20px;background:radial-gradient(420px 200px at 100% 0%,rgba(255,31,61,.28),transparent 65%),radial-gradient(380px 220px at 0% 100%,rgba(29,107,255,.38),transparent 62%),linear-gradient(135deg,#061029,#030814);border:1px solid transparent;background-clip:padding-box;box-shadow:0 0 0 1px rgba(61,160,255,.35),0 0 34px rgba(29,107,255,.28),0 0 60px rgba(255,31,61,.12)}
.tt-launch::before{content:"";position:absolute;inset:-1px;z-index:-1;border-radius:inherit;padding:1.5px;background:conic-gradient(from var(--la,0deg),#ff1f3d,#3da0ff,#f5c542,#3da0ff,#ff1f3d);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:ttLaunchSpin 6s linear infinite}
@property --la{syntax:"<angle>";inherits:false;initial-value:0deg}
@keyframes ttLaunchSpin{to{--la:360deg}}
.tt-launch-grid{position:absolute;inset:0;z-index:-1;opacity:.5;background-image:linear-gradient(rgba(61,160,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(61,160,255,.12) 1px,transparent 1px);background-size:26px 26px;-webkit-mask-image:linear-gradient(120deg,transparent 10%,#000 60%,transparent 100%);mask-image:linear-gradient(120deg,transparent 10%,#000 60%,transparent 100%)}
.tt-launch-corner{position:absolute;width:16px;height:16px;border:2px solid var(--cy);opacity:.85;pointer-events:none}
.tt-launch-corner.tl{top:8px;left:8px;border-right:0;border-bottom:0;border-top-left-radius:6px}.tt-launch-corner.br{bottom:8px;right:8px;border-left:0;border-top:0;border-bottom-right-radius:6px}
.tt-launch-txt{flex:1 1 260px;min-width:0}
.tt-launch-tag{display:inline-flex;align-items:center;gap:8px;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.16em;color:var(--cy);padding:6px 10px;border:1px solid var(--line);border-radius:999px;background:rgba(61,160,255,.08)}
.tt-launch-tag b{width:7px;height:7px;border-radius:50%;background:var(--red);box-shadow:0 0 10px var(--red);animation:ttLaunchPulse 1.4s ease-in-out infinite}
@keyframes ttLaunchPulse{50%{opacity:.35;transform:scale(.7)}}
.tt-launch h3{margin:12px 0 4px;font-size:24px;line-height:1.12;letter-spacing:-.02em;background:linear-gradient(90deg,#fff,#9fd0ff 60%,#ffe28a);-webkit-background-clip:text;background-clip:text;color:transparent}
.tt-launch p{margin:0;color:var(--mut);font-size:14px;max-width:46ch}.tt-launch p b{color:var(--gold2)}
.tt-launch-act{display:flex;flex-direction:column;align-items:stretch;gap:8px;flex:0 0 auto;min-width:210px}
.tt-launch-btn{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:12px 22px;border-radius:14px;color:#fff;font-weight:800;font-size:16px;letter-spacing:.01em;background:linear-gradient(180deg,#ff3a55,#e0102f);box-shadow:0 8px 26px rgba(255,31,61,.5),inset 0 1px 0 rgba(255,255,255,.35);overflow:hidden;transition:transform .15s,box-shadow .15s}
.tt-launch-btn::after{content:"";position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:ttLaunchShine 3.2s ease-in-out infinite}
@keyframes ttLaunchShine{60%,100%{left:130%}}
.tt-launch-btn:hover{transform:translateY(-1px);box-shadow:0 12px 36px rgba(255,31,61,.65),inset 0 1px 0 rgba(255,255,255,.4)}.tt-launch-btn:active{transform:translateY(1px)}
.tt-launch-btn svg{transition:transform .15s}.tt-launch-btn:hover svg{transform:translateX(3px)}
.tt-launch-sub{text-align:center;font-size:13px;font-weight:600;color:var(--cy);padding:6px;border-radius:10px}.tt-launch-sub:hover{background:rgba(61,160,255,.1)}
.tt-launch.compact{padding:14px 16px 14px 18px}.tt-launch.compact h3{margin:8px 0 0;font-size:19px}.tt-launch.compact .tt-launch-act{min-width:190px}
@media(max-width:520px){.tt-launch{padding:18px 16px}.tt-launch h3{font-size:21px}.tt-launch-act{width:100%}}
@media(prefers-reduced-motion:reduce){.tt-launch::before,.tt-launch-btn::after,.tt-launch-tag b{animation:none!important}}
@media(prefers-reduced-motion:reduce){.tt *,.tt *::before,.tt *::after{animation:none!important;transition:none!important}}
/* ═══════════ PRISME — design holographique TUBETOP (v3) ═══════════ */
.tt{--bg:#02030a;--cy:#38e1ff;--blue:#6a5cff;--vio:#8a6bff;--red:#ff2e63;--gold:#ffd166;--gold2:#ffe9a8;--mut:#9aa6cf;--line:rgba(140,160,255,.2);--glow:0 0 0 1px rgba(56,225,255,.4),0 0 28px rgba(106,92,255,.4);
position:relative;isolation:isolate;background:linear-gradient(180deg,#02030a,#050719 55%,#02030a)}
.tt::before{content:"";position:fixed;inset:-15% -10%;z-index:-2;pointer-events:none;will-change:transform;
background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"),
radial-gradient(42% 36% at 18% 18%,rgba(106,92,255,.38),transparent 70%),radial-gradient(38% 32% at 86% 12%,rgba(56,225,255,.22),transparent 70%),radial-gradient(46% 40% at 72% 88%,rgba(255,46,99,.2),transparent 70%);animation:ttDrift 30s ease-in-out infinite alternate}
@keyframes ttDrift{to{transform:translate3d(3%,2%,0) scale(1.08) rotate(2deg)}}
.tt::after{content:"";position:fixed;left:-20%;right:-20%;bottom:0;height:48vh;z-index:-1;pointer-events:none;opacity:.5;
background-image:linear-gradient(rgba(130,160,255,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(130,160,255,.16) 1px,transparent 1px);background-size:46px 46px;
transform:perspective(480px) rotateX(64deg);transform-origin:50% 100%;-webkit-mask-image:linear-gradient(0deg,#000,transparent 85%);mask-image:linear-gradient(0deg,#000,transparent 85%)}

/* panneaux de verre à bord iridescent qui suit le doigt / le curseur */
.tt-box,.tt-cc,.tt-tile,.tt-vc,.tt-hero{position:relative;border:1px solid transparent;background:linear-gradient(160deg,rgba(26,30,72,.6),rgba(6,8,26,.78));box-shadow:0 22px 50px -26px rgba(0,0,0,.95),inset 0 1px 0 rgba(255,255,255,.06)}
.tt-box,.tt-hero,.tt-cc{backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%)}
.tt-box::before,.tt-cc::before,.tt-tile::before,.tt-hero::before,.tt-vc::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;z-index:3;
background:radial-gradient(200px circle at var(--mx,50%) var(--my,-60%),rgba(120,240,255,.95),rgba(150,100,255,.6) 38%,transparent 72%),linear-gradient(160deg,rgba(150,170,255,.4),rgba(150,170,255,.06) 42%,rgba(255,60,110,.28));
-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.tt-vc{border:0}.tt-vc::before{inset:0}
.tt-box:hover,.tt-tile:hover{border-color:transparent}
.tt-vc:hover{transform:translateY(-4px);border-color:transparent;box-shadow:0 26px 50px -22px rgba(106,92,255,.7),0 0 0 1px rgba(56,225,255,.25)}
.tt-th img{transition:transform .5s cubic-bezier(.2,.7,.2,1)}.tt-vc:hover .tt-th img{transform:scale(1.07)}
.ch-hero{border-color:transparent!important;box-shadow:0 0 50px rgba(106,92,255,.28),0 22px 50px -26px rgba(0,0,0,.95)!important}
.tt-hero{padding:34px 26px;border-radius:26px;box-shadow:0 0 60px rgba(106,92,255,.25),0 22px 50px -26px rgba(0,0,0,.95)}
.tt-hero::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:2;background:linear-gradient(115deg,transparent 42%,rgba(120,240,255,.1) 50%,transparent 58%);background-size:260% 100%;animation:ttSweep 8s linear infinite}
@keyframes ttSweep{from{background-position:130% 0}to{background-position:-130% 0}}
.tt-hero h1{background:linear-gradient(95deg,#fff 10%,#b9a8ff 45%,#6fe9ff 75%,#ffe9a8);-webkit-background-clip:text;background-clip:text;color:transparent}
.tt-tile b{background:linear-gradient(90deg,#fff,#9be9ff);-webkit-background-clip:text;background-clip:text;color:transparent;font-variant-numeric:tabular-nums}

/* titres numérotés façon HUD */
.tt-main{counter-reset:ttsec}
.tt h2{counter-increment:ttsec;position:relative;padding-left:46px}
.tt h2::before{content:"0" counter(ttsec);position:absolute;left:0;top:50%;transform:translateY(-50%);font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em;color:var(--cy);border:1px solid rgba(56,225,255,.4);border-radius:6px;padding:5px 6px;background:rgba(56,225,255,.08);text-shadow:0 0 10px rgba(56,225,255,.8)}

/* en-tête */
.tt-top{background:rgba(2,3,10,.6);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border-bottom:0}
.tt-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,#6a5cff,#38e1ff,#ff2e63,transparent);opacity:.75}
.tt-logo{text-shadow:0 0 18px rgba(138,107,255,.55)}
.tt-nl.on{color:#fff;border-bottom-color:transparent;background:linear-gradient(180deg,rgba(106,92,255,.28),rgba(56,225,255,.05));box-shadow:inset 0 -2px 0 var(--cy)}.tt-nl.on svg{color:var(--cy)}
.tt-ic,.tt-search.open{background:rgba(10,12,36,.7);border-color:var(--line)}

/* boutons, champs, puces */
.tt-btn{border-color:rgba(150,170,255,.28);background:linear-gradient(180deg,rgba(106,92,255,.2),rgba(106,92,255,.08))}
.tt-btn:hover{border-color:var(--cy);box-shadow:var(--glow)}
.tt-btn.red,.tt-pill.red{background:linear-gradient(135deg,#ff2e63,#ff6a3d);box-shadow:0 8px 26px rgba(255,46,99,.45),inset 0 1px 0 rgba(255,255,255,.35)}
.tt-btn.gold{border-color:var(--gold);color:var(--gold2)}
.tt input,.tt select,.tt textarea{background:rgba(4,6,22,.85);border-color:rgba(150,170,255,.22)}
.tt input:focus,.tt select:focus,.tt textarea:focus{border-color:var(--cy);box-shadow:0 0 0 3px rgba(56,225,255,.2),0 0 22px rgba(106,92,255,.3)}
.tt-chip{border-color:rgba(150,170,255,.22);background:rgba(106,92,255,.08)}.tt-chip.on{background:linear-gradient(135deg,#6a5cff,#ff2e63);box-shadow:0 6px 20px rgba(106,92,255,.45)}
.tt ::selection{background:rgba(138,107,255,.5)}

/* entrée en scène */
.tt-main>*{animation:ttRise .65s cubic-bezier(.2,.7,.2,1) both}
.tt-main>*:nth-child(2){animation-delay:.06s}.tt-main>*:nth-child(3){animation-delay:.12s}.tt-main>*:nth-child(4){animation-delay:.18s}.tt-main>*:nth-child(n+5){animation-delay:.24s}
@keyframes ttRise{from{opacity:0;transform:translateY(14px)}}

/* mobile : dock flottant */
@media(max-width:900px){
  .tt-main{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}
  .tt-bn{left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom,0px));border:1px solid rgba(150,170,255,.28);border-radius:26px;padding:6px;background:rgba(6,8,26,.78);backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);box-shadow:0 18px 40px -10px rgba(0,0,0,.85),0 0 32px rgba(106,92,255,.3)}
  .tt-bn a{position:relative;border-radius:18px;transition:color .2s,background .2s}
  .tt-bn a.on{color:#fff;background:linear-gradient(180deg,rgba(106,92,255,.38),rgba(56,225,255,.1))}
  .tt-bn a.on::before{content:"";position:absolute;top:-1px;left:28%;right:28%;height:2px;border-radius:2px;background:linear-gradient(90deg,#6a5cff,#38e1ff);box-shadow:0 0 12px var(--cy)}
  .tt-bn a.on svg{filter:drop-shadow(0 0 6px var(--cy))}
}
/* Panneau de données TikTok */
.tt-ttp{position:relative;border-radius:16px;padding:12px;margin:12px 0;background:linear-gradient(160deg,rgba(10,14,40,.85),rgba(4,6,20,.9));border:1px solid rgba(56,225,255,.28);box-shadow:inset 0 0 30px rgba(56,225,255,.06),0 0 26px rgba(106,92,255,.22);overflow:hidden}
.tt-ttp::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 4px);opacity:.6}
.tt-ttp header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;position:relative}
.tt-ttp header small{color:var(--mut);font-size:11px}
.tt-ttp-src{display:inline-flex;align-items:center;gap:7px;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.14em;color:var(--cy)}
.tt-ttp-src i{width:7px;height:7px;border-radius:50%;background:#2dff9b;box-shadow:0 0 10px #2dff9b;animation:ttLaunchPulse 1.6s ease-in-out infinite}
.tt-ttp-grid{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.tt-ttp .cell{position:relative;padding:10px 8px 9px;border-radius:12px;background:rgba(255,255,255,.035);border:1px solid rgba(150,170,255,.14);text-align:center;overflow:hidden}
.tt-ttp .cell::before{content:"";position:absolute;left:18%;right:18%;top:0;height:2px;border-radius:2px;background:var(--k);box-shadow:0 0 12px var(--k)}
.tt-ttp .cell small{display:block;font:700 9.5px/1.1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;color:var(--mut)}
.tt-ttp .cell b{display:block;margin-top:6px;font:800 22px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 0 16px var(--k)}
.tt-ttp .v{--k:#38e1ff}.tt-ttp .l{--k:#ff2e63}.tt-ttp .c{--k:#8a6bff}.tt-ttp .s{--k:#ffd166}
.tt-ttp.mini{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 0;padding:7px 10px;border-radius:12px}
.tt-ttp.mini .tt-ttp-src{font-size:9.5px}
.tt-ttp.mini span:not(.tt-ttp-src){display:inline-flex;align-items:center;gap:5px;color:var(--k);font-size:12px}
.tt-ttp.mini b{font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#fff;font-variant-numeric:tabular-nums}
@media(max-width:420px){.tt-ttp-grid{grid-template-columns:repeat(2,1fr)}}
/* Sélecteur de vidéo pour participer */
.tt-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.tt-pick-it{position:relative;display:flex;flex-direction:column;gap:5px;text-align:left;padding:8px;border-radius:14px;color:inherit;cursor:pointer;background:rgba(10,14,40,.7);border:1px solid rgba(150,170,255,.22);transition:transform .15s,border-color .15s,box-shadow .15s}
.tt-pick-it img,.tt-pick-it .ph{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;background:#0b0f2a}
.tt-pick-it b{font-size:13px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tt-pick-it small{color:var(--mut);font-size:11px}
.tt-pick-it:hover{transform:translateY(-2px);border-color:var(--cy)}
.tt-pick-it.on{border-color:var(--cy);box-shadow:0 0 0 1px var(--cy),0 0 26px rgba(56,225,255,.4);background:linear-gradient(160deg,rgba(56,225,255,.14),rgba(106,92,255,.12))}
.tt-pick-it .ck{position:absolute;top:12px;right:12px;font:700 10px/1 ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;font-style:normal;color:#02030a;background:var(--cy);padding:4px 7px;border-radius:999px}
/* Notifications + mode léger */
.tt-notif{margin:8px 0}.tt-notif ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
.tt-notif li{padding:8px 10px;border-radius:12px;background:rgba(10,14,40,.7);border:1px solid var(--line);font-size:13px;display:grid;gap:2px}
.tt-notif li span{color:var(--mut)}.tt-notif li small{color:var(--cy);font-size:11px}
.tt.lite::before{animation:none}.tt.lite::after{display:none}
.tt.lite .tt-box,.tt.lite .tt-hero,.tt.lite .tt-cc,.tt.lite .tt-top,.tt.lite .tt-bn{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.tt.lite .tt-main>*,.tt.lite .tt-hero::after,.tt.lite .tt-launch::before,.tt.lite .tt-launch-btn::after{animation:none!important}
/* Envoi d'image */
.tt-up{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.tt-up-pv{display:flex;flex-direction:column;gap:8px;width:100%}
.tt-up-pv img{width:100%;max-height:180px;object-fit:cover;border-radius:14px;border:1px solid var(--line)}
.ch-img{width:100%;max-height:220px;object-fit:cover;border-radius:14px;margin:10px 0}
.ch-links{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.ch-links a{display:inline-flex;align-items:center;padding:8px 12px;border-radius:999px;border:1px solid rgba(56,225,255,.4);background:rgba(56,225,255,.08);color:var(--cy);font-weight:600;font-size:13px}
/* Panneau sponsor d'un challenge */
.ch-sp{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:10px 0;padding:10px 14px;border-radius:14px;border:1px solid rgba(255,209,102,.4);background:linear-gradient(135deg,rgba(255,209,102,.1),rgba(106,92,255,.08))}
.ch-sp span{font:700 10px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.16em;color:var(--gold)}
.ch-sp img{height:34px;width:auto;max-width:120px;object-fit:contain;background:#fff;border-radius:8px;padding:4px 8px}
.ch-sp b{font-size:15px}
/* Catégories de challenges */
.tt-cats{display:flex;flex-wrap:wrap;gap:8px}
.tt-cat-pick{display:flex;flex-direction:column;gap:8px;width:100%}
.tt-cat-plus{min-width:40px;font-weight:800;font-size:16px;line-height:1;border-style:dashed;color:var(--cy);border-color:rgba(56,225,255,.5)}
.tt-cat-add{display:flex;gap:8px;flex-wrap:wrap}.tt-cat-add input{flex:1 1 180px}
.tt-cat-tag{display:inline-flex;align-items:center;margin-left:8px;padding:4px 10px;border-radius:999px;font:700 10.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--cy);border:1px solid rgba(56,225,255,.4);background:rgba(56,225,255,.08)}
.tt-cats.filter{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.tt-cats.filter::-webkit-scrollbar{display:none}.tt-cats.filter .tt-chip{white-space:nowrap;flex:0 0 auto}
@media(prefers-reduced-motion:reduce){.tt::before,.tt-hero::after,.tt-main>*{animation:none!important}}

  .tt-bn a.on{color:#ffd66b;background:linear-gradient(180deg,rgba(255,194,26,.2),rgba(122,60,255,.14));box-shadow:inset 0 0 0 1.5px rgba(255,214,107,.7),0 0 20px rgba(255,194,26,.3)}
  .tt-bn a.on::before{background:linear-gradient(90deg,#ffe28a,#ffc21a);box-shadow:0 0 12px #ffc21a}
  .tt-bn a.on svg{filter:drop-shadow(0 0 6px rgba(255,194,26,.8))}

.tt-wa{position:fixed;right:14px;bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:50;display:block;width:76px;height:76px;border-radius:50%;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5));transition:transform .2s}
.tt-wa:hover{transform:scale(1.06)}.tt-wa img{display:block;width:100%;height:100%;object-fit:contain}
@media(max-width:900px){.tt-wa{width:62px;height:62px;right:10px;bottom:calc(92px + env(safe-area-inset-bottom,0px))}}
`;
