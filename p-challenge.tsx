"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Shell, Avatar, fmt, LaunchCta, AdSlot } from "@/components/ui";

type Row = Record<string, any>;

/* Partage du challenge : feuille de partage du téléphone, sinon copie du lien ; bouton WhatsApp direct */
function ShareChallenge({ id, title }: { id: string; title: string }) {
  const [note, setNote] = useState("");
  const url = `https://tubetop.top/challenge/?id=${id}`;
  const text = `${title} sur TUBETOP : participe et tente de gagner la cagnotte !`;
  async function share() {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") { await navigator.share({ title, text, url }); return; }
      await navigator.clipboard.writeText(url); setNote("Lien copié.");
    } catch { /* partage annulé */ }
  }
  const wa = "https://wa.me/?text=" + encodeURIComponent(`${text}\n${url}`);
  return (
    <div className="ch-share">
      <button type="button" className="tt-btn" onClick={share}>Partager</button>
      <a className="tt-btn" href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      {note && <small>{note}</small>}
    </div>
  );
}
const ERR: Record<string, string> = {
  challenge_closed: "Ce challenge n’est pas ouvert en ce moment.",
  video_too_old: "Cette vidéo est trop ancienne : publiez une vidéo récente pour participer.",
  bad_video: "Choisissez l’une de vos vidéos TikTok.",
  already_joined: "Vous participez déjà à ce challenge.",
  video_used: "Cette vidéo participe déjà à un challenge.",
  reference_required: "Saisissez la référence de votre paiement (6 caractères minimum).",
  no_creator_profile: "Créez d’abord votre profil créateur.",
  login_required: "Connectez-vous d’abord.",
  consent_required: "Cochez la case de certification avant de continuer.",
  mali_only: "Ce challenge est réservé aux créateurs du Mali.",
  tiktok_required: "Ajoutez votre vidéo TikTok par son lien dans « Mes contenus » (ou connectez TikTok) : votre score est calculé sur ses statistiques TikTok.",
  video_not_in_tiktok: "Choisissez une vidéo TikTok issue de votre compte connecté, puis actualisez vos vidéos TikTok.",
  payment_required: "Ce challenge est payant : utilisez le bouton de paiement.",
  bad_address: "Numéro de réception invalide : saisissez votre numéro Orange ou Moov Money à 8 chiffres (ex. 76 00 00 00).",
  maya_bad_response: "Le service de paiement ne répond pas correctement. Réessayez dans un instant.",
  maya_not_configured: "Le paiement automatique n’est pas encore ouvert. Réessayez plus tard.",
  free_challenge: "Ce challenge est gratuit.",
  challenge_entries_one_per_user: "Vous participez déjà à ce challenge.",
  challenge_entries_one_per_creator: "Vous participez déjà à ce challenge.",
};
// Numéro malien à 8 chiffres (accepte +223, 00223, espaces, tirets)
function phone8(v: string): string | null {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("00223")) d = d.slice(5);
  else if (d.startsWith("223") && d.length === 11) d = d.slice(3);
  return /^\d{8}$/.test(d) ? d : null;
}
const explain = (m: string) => Object.entries(ERR).find(([k]) => m.includes(k))?.[1] ?? m;
function useNow() { const [n, setN] = useState(Date.now()); useEffect(() => { const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t); }, []); return n; }
function remain(end: string, now: number) { const s = Math.max(0, Math.floor((new Date(end).getTime() - now) / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, done: s === 0 }; }
const fee = (n: number) => (n > 0 ? `${n.toLocaleString("fr-FR")} FCFA` : "Gratuit");

const hl = (t: string) => t.split(/(\d+ %)/).map((p, i) => (/^\d+ %$/.test(p) ? <b key={i}>{p}</b> : p));
function CgDefs() { return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true"><defs><linearGradient id="cgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b0" /><stop offset=".5" stopColor="#ffc21a" /><stop offset="1" stopColor="#c98a12" /></linearGradient><linearGradient id="cgP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a5cff" /><stop offset="1" stopColor="#3b2bb8" /></linearGradient></defs></svg>; }
function CgTrophy({ className }: { className?: string }) { return <svg className={className} viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28v14c0 9-6 16-14 16s-14-7-14-16z" fill="url(#cgG)" /><path d="M18 12H9c0 9 4 14 10 15M46 12h9c0 9-4 14-10 15" fill="none" stroke="url(#cgG)" strokeWidth="3" strokeLinecap="round" /><path d="M32 14l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#fff6c8" opacity=".85" /><path d="M29 37h6v9h-6z" fill="url(#cgG)" /><path d="M23 46h18v5H23z" fill="url(#cgG)" /><rect x="19" y="51" width="26" height="6" rx="2" fill="#1d2a6b" stroke="url(#cgG)" /></svg>; }
function CgGift({ className }: { className?: string }) { return <svg className={className} viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="28" width="44" height="28" rx="3" fill="url(#cgP)" /><rect x="7" y="19" width="50" height="11" rx="3" fill="#5a45e6" /><rect x="29" y="19" width="6" height="37" fill="url(#cgG)" /><path d="M32 19C24 5 11 9 18 19zM32 19C40 5 53 9 46 19z" fill="url(#cgG)" /><ellipse cx="50" cy="55" rx="9" ry="3.4" fill="url(#cgG)" /><ellipse cx="50" cy="51.5" rx="9" ry="3.4" fill="#ffe28a" /></svg>; }
function CgBag({ className }: { className?: string }) { return <svg className={className} viewBox="0 0 64 64" aria-hidden="true"><path d="M24 6l4 6h8l4-6-4 3-4-4-4 4z" fill="url(#cgG)" /><path d="M23 14c5 4 13 4 18 0l-3 9c9 4 15 12 15 22 0 9-9 14-21 14S11 54 11 45c0-10 6-18 15-22z" fill="url(#cgG)" /><text x="32" y="50" textAnchor="middle" fontSize="12" fontWeight="900" fill="#3a2600" fontFamily="Arial,sans-serif">FCFA</text></svg>; }
function CgCrown({ className }: { className?: string }) { return <svg className={className} viewBox="0 0 64 48" aria-hidden="true"><path d="M4 38L8 12l14 14L32 6l10 20L56 12l4 26z" fill="url(#cgG)" /><rect x="6" y="40" width="52" height="6" rx="2" fill="url(#cgG)" /><circle cx="8" cy="10" r="3" fill="#fff1b0" /><circle cx="32" cy="5" r="3" fill="#fff1b0" /><circle cx="56" cy="10" r="3" fill="#fff1b0" /></svg>; }
function CgUsers() { return <svg viewBox="0 0 64 48" fill="currentColor" aria-hidden="true"><circle cx="32" cy="14" r="9" /><path d="M14 44c0-10 8-16 18-16s18 6 18 16z" /><circle cx="13" cy="19" r="6" opacity=".8" /><circle cx="51" cy="19" r="6" opacity=".8" /><path d="M0 40c0-7 5-11 12-11 2 0 4 .4 5 1-4 3-6 7-6 10zM64 40c0-7-5-11-12-11-2 0-4 .4-5 1 4 3 6 7 6 10z" opacity=".8" /></svg>; }
function CgTi({ k }: { k: string }) {
  const p: Record<string, React.ReactNode> = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    hourglass: <path d="M6 3h12M6 21h12M7 3c0 6 5 6 5 9s-5 3-5 9M17 3c0 6-5 6-5 9s5 3 5 9" />,
    stopwatch: <><circle cx="12" cy="14" r="8" /><path d="M12 10v4M9 2h6M12 2v4" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[k]}</svg>;
}

function Inner() {
  const wanted = useSearchParams().get("id");
  const now = useNow();
  const [list, setList] = useState<Row[] | undefined>(undefined); const [rank, setRank] = useState<Row[]>([]);
  const [cat, setCat] = useState(""); const [uid, setUid] = useState<string | null>(null); const [vids, setVids] = useState<Row[]>([]); const [mine, setMine] = useState<Row | null>(null);
  const [pool, setPool] = useState<Row | null>(null); const [addr, setAddr] = useState(""); const [consent, setConsent] = useState(false); const [payUrl, setPayUrl] = useState(""); const [gains, setGains] = useState<Row[]>([]);
  const [tts, setTts] = useState<Record<string, Row>>({}); const [vid, setVid] = useState(""); const [ref, setRef] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const lock = useRef(false);

  const shown = cat ? (list ?? []).filter((x) => x.category_id === cat) : (list ?? []);
  const c = shown.find((x) => x.id === wanted) ?? shown.find((x) => x.status === "active") ?? shown[0];
  const cats = [...new Map((list ?? []).filter((x) => x.category).map((x) => [x.category.id, x.category.name])).entries()] as [string, string][];

  const load = useCallback(async () => {
    const { data } = await supabase.from("challenges").select("id,title,description,prize_text,starts_at,ends_at,entry_fee,status,created_at,sponsor_name,sponsor_amount,creator_user_id,launch_fee,launch_paid,image_url,links,video_url,sponsor_logo_url,category_id, category:challenge_categories(id,name)").in("status", ["active", "closed"]).order("starts_at", { ascending: false });
    setList((data ?? []) as Row[]);
  }, []);
  useEffect(() => { supabase.rpc("tubetop_finalize_due_challenges").then(() => load()); }, [load]);

  const loadChallenge = useCallback(async () => {
    if (!c) return;
    const { data: r } = await supabase.rpc("tubetop_challenge_ranking", { p_challenge: c.id }); setRank((r ?? []) as Row[]);
    const { data: pl } = await supabase.rpc("tubetop_challenge_pool", { p_challenge: c.id }); setPool(Array.isArray(pl) ? (pl[0] as Row) ?? null : (pl as Row | null));
    const { data: s } = await supabase.auth.getSession(); const u = s.session?.user.id ?? null; setUid(u);
    if (!u) return;
    const { data: e } = await supabase.from("challenge_entries").select("status,video_id").eq("challenge_id", c.id).eq("user_id", u).maybeSingle(); setMine(e as Row | null);
    const { data: g } = await supabase.from("challenge_payouts").select("rank,amount,status").eq("challenge_id", c.id).eq("user_id", u); setGains((g ?? []) as Row[]);
    const { data: cr } = await supabase.from("creator_profiles").select("id").eq("user_id", u).maybeSingle();
    if (cr) { const { data: v } = await supabase.from("videos").select("id,title,thumbnail_url,platform,published_at").eq("creator_id", cr.id).eq("status", "active").order("created_at", { ascending: false }); setVids((v ?? []) as Row[]);
      const ids = (v ?? []).filter((x: Row) => x.platform === "tiktok").map((x: Row) => x.id);
      if (ids.length) { const { data: st } = await supabase.rpc("tubetop_tiktok_video_stats", { p_video_ids: ids }); setTts(Object.fromEntries((st ?? []).map((s: Row) => [s.video_id, s]))); }
    }
  }, [c?.id]);
  useEffect(() => { loadChallenge(); const t = setInterval(loadChallenge, 30000); return () => clearInterval(t); }, [loadChallenge]);

  // Changement de défi : ne pas garder le paiement ni le statut du précédent
  useEffect(() => { setMine(null); setPayUrl(""); setVid(""); setMsg(""); setConsent(false); setGains([]); }, [c?.id]);

  // Seules les vidéos publiées au plus 10 jours avant le début du challenge peuvent participer
  function recent(v: Row) { return !c || (!!v.published_at && new Date(v.published_at).getTime() >= new Date(c.starts_at).getTime() - 10 * 864e5); }

  async function fnError(error: any): Promise<string> {
    try { const j = await error.context.json(); return explain(String(j.error ?? error.message)); } catch { return explain(String(error?.message ?? error)); }
  }
  // Une seule participation par compte et par challenge : verrou anti double-clic + contrôle frais juste avant l'envoi
  // (le serveur et un index unique en base font foi, voir supabase/migrations/une_participation_par_compte.sql)
  async function join() {
    if (lock.current) return;
    lock.current = true;
    try { await doJoin(); } finally { lock.current = false; }
  }
  async function doJoin() {
    if (!c || !vid) return setMsg("Choisissez une vidéo.");
    if (!consent) return setMsg(ERR.consent_required);
    if (mine?.status === "approved") return setMsg(ERR.already_joined);
    setBusy(true); setMsg("");
    if (uid) {
      const { data: cur } = await supabase.from("challenge_entries").select("status,video_id").eq("challenge_id", c.id).eq("user_id", uid).maybeSingle();
      if (cur?.status === "approved") { setBusy(false); setMine(cur as Row); return setMsg(ERR.already_joined); }
    }
    if (c.entry_fee > 0) {
      const num = phone8(addr);
      if (!num) { setBusy(false); return setMsg(ERR.bad_address); }
      const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "challenge_create", challenge_id: c.id, video_id: vid, address: num, consent: true } });
      setBusy(false);
      if (error) { const m = await fnError(error); if (m === ERR.already_joined) loadChallenge(); return setMsg(m); }
      if (data?.status === "approved") { setMsg(ERR.already_joined); return loadChallenge(); }
      if (data?.pay_url) { setPayUrl(data.pay_url); setMsg("Ouvrez la page de paiement, payez, puis revenez ici : votre participation sera validée automatiquement."); }
      return loadChallenge();
    }
    const { error } = await supabase.rpc("tubetop_join_challenge", { p_challenge: c.id, p_video: vid, p_address: addr.trim(), p_consent: true });
    setBusy(false);
    if (error) { const m = explain(error.message); if (m === ERR.already_joined) loadChallenge(); return setMsg(m); }
    setMsg("Participation enregistrée. Bonne chance."); loadChallenge();
  }
  useEffect(() => {
    if (!(mine && mine.status === "pending") && !payUrl) return;
    const t = setInterval(async () => { await supabase.functions.invoke("crown-maya", { body: { action: "sync" } }); loadChallenge(); }, 6000);
    return () => clearInterval(t);
  }, [mine?.status, payUrl, loadChallenge]);

  if (list === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  const filterBar = cats.length > 0 && <div className="tt-cats filter" role="tablist" aria-label="Catégories de challenges" style={{ margin: "6px 0 12px" }}><button className={"tt-chip" + (!cat ? " on" : "")} onClick={() => setCat("")}>Toutes</button>{cats.map(([id, name]) => <button key={id} className={"tt-chip" + (cat === id ? " on" : "")} onClick={() => setCat(id)}>{name}</button>)}</div>;
  if (!c) return <Shell><h2>Challenges</h2>{filterBar}<AdSlot placement="category_banner" /><p className="tt-msg">{list.length ? "Aucun challenge dans cette catégorie pour le moment." : "Aucun challenge pour le moment. Revenez bientôt."}</p></Shell>;
  const t = remain(c.ends_at, now); const open = c.status === "active" && !t.done && new Date(c.starts_at).getTime() <= now;
  const max = Math.max(1, ...rank.map((r) => Number(r.score)));
  const podium = rank.slice(0, 3);
  const isMember = !!mine && mine.status === "approved";
  const myRank = isMember ? rank.find((r) => r.video_id === mine!.video_id) : undefined;
  const myVid = isMember ? vids.find((v) => v.id === mine!.video_id) : undefined;
  const isMe = (r: Row) => isMember && r.video_id === mine!.video_id;
  return (
    <Shell>
      <style>{`.ch-hero{border-radius:26px!important;background:radial-gradient(420px 260px at 90% 0,rgba(255,194,26,.2),transparent 70%),linear-gradient(170deg,rgba(40,28,100,.85),rgba(7,9,32,.96))!important;border:1px solid rgba(255,214,107,.5)!important}
.ch-hero h1{font-size:clamp(26px,4vw,40px)!important;letter-spacing:-.5px;line-height:1.1}.ch-tag{background:linear-gradient(90deg,#ffe28a,#ffc21a)!important;color:#1a1100!important}
.ch-share{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0}.ch-share small{color:#cfe0ff}
.ch-img{max-height:320px!important;border-radius:20px!important;box-shadow:0 18px 40px -18px #000}
.ch-cd div{min-width:68px!important;background:linear-gradient(180deg,rgba(255,194,26,.16),rgba(122,60,255,.14))!important;border-color:rgba(255,214,107,.45)!important}.ch-cd b{color:#ffe28a;font-size:28px!important}
.cg{position:relative;margin:14px 0;padding:clamp(14px,3vw,24px);border-radius:28px;text-align:center;overflow:hidden;border:1px solid rgba(61,160,255,.5);background:radial-gradient(520px 240px at 50% -8%,rgba(245,197,66,.2),transparent 70%),radial-gradient(420px 300px at 100% 100%,rgba(122,60,255,.28),transparent 70%),radial-gradient(380px 260px at 0 100%,rgba(29,107,255,.25),transparent 70%),linear-gradient(170deg,#0b1a4a,#050c26 72%);box-shadow:0 0 0 1px rgba(61,160,255,.22),0 0 42px rgba(29,107,255,.3),inset 0 0 60px rgba(29,107,255,.12)}
.cg::before{content:"";position:absolute;inset:7px;border-radius:22px;border:1px solid rgba(255,214,107,.2);pointer-events:none}
.cg>*{position:relative}
.cg-top{display:flex;align-items:center;justify-content:center;gap:clamp(6px,2vw,16px)}
.cg-side{flex:none;width:clamp(42px,13vw,96px);height:auto;filter:drop-shadow(0 6px 14px rgba(245,197,66,.4))}
.cg-mid{flex:1;min-width:0}
.cg-tw{position:relative;display:inline-block;margin-top:clamp(14px,3.4vw,24px);filter:drop-shadow(0 0 14px rgba(245,197,66,.55))}
.cg-crown{position:absolute;left:50%;top:clamp(-24px,-4.6vw,-34px);width:clamp(30px,7vw,50px);transform:translateX(-50%);filter:drop-shadow(0 0 8px rgba(245,197,66,.7))}
.cg-title{display:block;padding:clamp(6px,1.6vw,10px) clamp(18px,5vw,48px);font-weight:900;font-size:clamp(15px,4.4vw,34px);letter-spacing:.01em;white-space:nowrap;color:#0a0f2c;background:linear-gradient(180deg,#fff1b0,#ffc21a 55%,#e0a81c);clip-path:polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%)}
.cg-sub{margin:8px 0 0;font-style:italic;font-weight:600;font-size:clamp(12px,3vw,19px);color:#e7eeff}
.cg-amt{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:clamp(6px,2.4vw,22px);margin:clamp(10px,2.4vw,18px) auto;padding:clamp(6px,1.8vw,12px) clamp(14px,4vw,44px);max-width:640px;border-radius:999px;border:1.5px solid rgba(255,214,107,.75);background:linear-gradient(180deg,rgba(6,10,36,.96),rgba(11,24,70,.92));box-shadow:0 0 26px rgba(245,197,66,.28),inset 0 0 24px rgba(61,160,255,.18)}
.cg-bag{width:clamp(40px,10vw,76px);height:auto;flex:none;filter:drop-shadow(0 4px 10px rgba(245,197,66,.5))}
.cg-amt b{font-size:clamp(34px,10vw,78px);font-weight:900;line-height:1.05;color:#fff;font-variant-numeric:tabular-nums;text-shadow:0 0 24px rgba(255,255,255,.35)}
.cg-amt em{font-style:italic;font-weight:900;font-size:clamp(24px,7vw,58px);line-height:1.05;background:linear-gradient(180deg,#fff1b0,#f5c542 60%,#e0a81c);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(245,197,66,.4))}
.cg-cd{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(5px,1.6vw,14px)}
.cg-t{display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.4vw,12px);padding:clamp(7px,1.6vw,12px) 4px;min-width:0;border-radius:14px;border:1px solid rgba(61,160,255,.65);background:linear-gradient(180deg,rgba(18,36,104,.85),rgba(6,12,42,.92));box-shadow:0 0 14px rgba(61,160,255,.32),inset 0 0 14px rgba(61,160,255,.14)}
.cg-t svg{width:clamp(16px,3.6vw,30px);height:auto;flex:none;color:var(--cy)}
.cg-t div{display:flex;flex-direction:column;align-items:center;line-height:1.05;min-width:0}
.cg-t b{font-size:clamp(19px,5.4vw,40px);font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.cg-t span{font-size:clamp(8px,2.2vw,15px);font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#cfe0ff}
.cg-rules{margin-top:clamp(18px,3vw,24px);padding:clamp(18px,3vw,22px) clamp(10px,2.4vw,18px) clamp(12px,2.4vw,16px);display:flex;align-items:center;gap:clamp(10px,2.4vw,18px);text-align:left;border-radius:18px;border:1px solid rgba(61,160,255,.45);background:rgba(5,10,36,.72);box-shadow:inset 0 0 22px rgba(61,160,255,.1)}
.cg-rules-tag{position:absolute!important;top:-12px;left:14px;padding:3px 14px;border-radius:999px;background:linear-gradient(90deg,#ffe28a,#ffc21a);color:#1a1100;font-weight:900;font-size:clamp(10px,2.4vw,13px);letter-spacing:.04em;box-shadow:0 0 14px rgba(245,197,66,.4)}
.cg-ico{flex:none;display:grid;place-items:center;width:clamp(42px,10vw,68px);aspect-ratio:1;border-radius:50%;border:2px solid var(--cy);color:#cfe6ff;box-shadow:0 0 16px rgba(61,160,255,.5),inset 0 0 12px rgba(61,160,255,.25)}
.cg-ico svg{width:58%;height:auto}
.cg-rules p{margin:0;padding-left:clamp(10px,2vw,14px);border-left:2px solid rgba(245,197,66,.75);font-size:clamp(12px,2.7vw,16px);line-height:1.55;color:#e7eeff}
.cg-rules p b{color:var(--gold)}
.cg-cta,.cg-joined{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:560px;margin:clamp(14px,2.6vw,20px) auto 0;padding:clamp(11px,2.4vw,15px) 24px;border-radius:999px;font-weight:900;font-size:clamp(13px,3.4vw,20px);letter-spacing:.02em;text-transform:uppercase;font-family:inherit}
.cg-cta{cursor:pointer;border:0;color:#1a1100;background:linear-gradient(180deg,#fff1b0,#ffc21a 55%,#e0a81c);box-shadow:0 0 28px rgba(245,197,66,.5),inset 0 1px 0 rgba(255,255,255,.75);transition:transform .15s,box-shadow .15s}
.cg-cta:hover{transform:translateY(-1px);box-shadow:0 0 38px rgba(245,197,66,.75),inset 0 1px 0 rgba(255,255,255,.75)}
.cg-joined{color:#86efac;border:1.5px solid #4ade80;background:linear-gradient(180deg,rgba(74,222,128,.16),rgba(74,222,128,.06));box-shadow:0 0 22px rgba(74,222,128,.25)}
.cg-joined span{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#4ade80;color:#052e16;font-size:15px}
.cg-foot{margin:clamp(10px,2vw,14px) 0 0;font-style:italic;font-size:clamp(11px,2.8vw,15px);color:#cfe0ff}
.cg-me{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:16px;border:1.5px solid #4ade80;background:linear-gradient(180deg,rgba(74,222,128,.14),rgba(74,222,128,.05));box-shadow:0 0 18px rgba(74,222,128,.18)}
.cg-me-ck{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#4ade80;color:#052e16;font-weight:900}
.cg-me b{display:block;color:#86efac}.cg-me small{display:block;margin-top:3px;color:#dfe3ee;line-height:1.45}
.cg-me-v{display:flex;align-items:center;gap:8px;margin-top:8px}.cg-me-v img{width:44px;height:58px;object-fit:cover;border-radius:8px}.cg-me-v i{font-style:normal;font-size:13px;color:#cfe0ff}
.cg-you{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;font-size:10px;font-weight:900;letter-spacing:.06em;color:#052e16;background:#4ade80;vertical-align:middle}
@media(max-width:520px){.cg-t svg{display:none}.cg-rules{flex-direction:column;align-items:flex-start}.cg-rules p{border-left:0;padding-left:0}.cg-ico{display:none}.cg{border-radius:22px}.cg::before{border-radius:17px}}
`}</style>
      <AdSlot placement="category_banner" />
      <LaunchCta />
      {filterBar}
      <div className="tt-box ch-hero">
        <span className="ch-tag">{c.status === "closed" || t.done ? "CHALLENGE TERMINÉ" : "CHALLENGE EN COURS"}</span>{c.category?.name && <span className="tt-cat-tag">{c.category.name}</span>}
        <h1 style={{ margin: "8px 0", fontSize: 26 }}>{c.title}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.image_url && <img className="ch-img" src={c.image_url} alt="" loading="lazy" />}
        <ShareChallenge id={c.id} title={c.title} />
        {c.description && <p style={{ color: "#dfe3ee", whiteSpace: "pre-line" }}>{c.description}</p>}
        {c.video_url && <ChallengeVideo url={c.video_url} />}
        {(c.sponsor_logo_url || c.sponsor_name) && <div className="ch-sp"><span>OFFERT PAR</span>{/* eslint-disable-next-line @next/next/no-img-element */}{c.sponsor_logo_url && <img src={c.sponsor_logo_url} alt={c.sponsor_name ?? "Sponsor"} loading="lazy" />}{c.sponsor_name && <b>{c.sponsor_name}</b>}</div>}
        <p style={{ margin: "6px 0" }}>Participation : <b>{fee(c.entry_fee)}</b>{c.prize_text ? <> · Récompense : <b>{c.prize_text}</b></> : null}</p>
        {open && <div className="ch-cd">{([["j", t.d], ["h", t.h], ["min", t.m], ["s", t.s]] as [string, number][]).map(([l, n]) => <div key={l}><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}</div>}
      </div>

      <section className="cg" aria-label="Cagnotte publique">
        <CgDefs />
        <div className="cg-top">
          <CgTrophy className="cg-side cg-l" />
          <div className="cg-mid">
            <div className="cg-tw"><CgCrown className="cg-crown" /><span className="cg-title">CAGNOTTE PUBLIQUE</span></div>
            <p className="cg-sub">{isMember ? "Vous êtes dans la course. Bonne chance !" : open ? "Participez et tentez votre chance !" : "Cagnotte du challenge"}</p>
          </div>
          <CgGift className="cg-side cg-r" />
        </div>
        <div className="cg-amt"><CgBag className="cg-bag" /><b>{Number(pool?.pool_total ?? 0).toLocaleString("fr-FR")}</b><em>FCFA</em></div>
        {open && <div className="cg-cd" role="timer" aria-label="Temps restant">{([["calendar", t.d, "Jours"], ["clock", t.h, "Heures"], ["hourglass", t.m, "Minutes"], ["stopwatch", t.s, "Secondes"]] as [string, number, string][]).map(([k, n, l]) => <div className="cg-t" key={k}><CgTi k={k} /><div><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div></div>)}</div>}
        <div className="cg-rules">
          <span className="cg-rules-tag">RÈGLES DE PARTICIPATION</span>
          <span className="cg-ico" aria-hidden="true"><CgUsers /></span>
          <p>{hl(`${Number(pool?.participants ?? 0)} participant(s) validé(s). `)}{hl(c.entry_fee > 0 ? (c.creator_user_id ? "50 % des participations alimentent la cagnotte, 20 % reviennent au créateur du défi, 30 % servent à l’entretien de la plateforme." : "70 % des participations alimentent la cagnotte, 30 % servent à l’entretien de la plateforme.") : "Participation gratuite.")}{Number(pool?.sponsor_amount ?? 0) > 0 ? <> Cagnotte sponsorisée{c.sponsor_name ? " par " + c.sponsor_name : ""} : <b>{Number(pool?.sponsor_amount).toLocaleString("fr-FR")} FCFA</b> ajoutés.</> : null} {hl("Répartition entre les trois premiers : 50 %, 30 % et 20 %.")}</p>
        </div>
        {isMember
          ? <div className="cg-joined" role="status"><span aria-hidden="true">✓</span> Vous participez déjà</div>
          : open && <button type="button" className="cg-cta" onClick={() => document.getElementById("participer")?.scrollIntoView({ behavior: "smooth", block: "center" })}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor" /></svg>Participer avec une vidéo</button>}
        <p className="cg-foot">Ensemble, faisons grandir la communauté !</p>
      </section>
      {open && (
        <div className="tt-box" id="participer"><div className="tt-form">
          <b>{isMember ? "Ma participation" : "Participer avec une vidéo"}</b>
          {!uid ? <Link className="tt-btn red" href="/dashboard/contenus">Se connecter pour participer</Link>
            : isMember ? <div className="cg-me" role="status"><span className="cg-me-ck" aria-hidden="true">✓</span><div><b>Vous participez déjà à ce challenge</b><small>Votre participation est validée. Une seule participation par compte et par challenge.{myRank ? ` Position actuelle : ${myRank.rank}${Number(myRank.rank) === 1 ? "er" : "e"} · ${fmt(myRank.score)} pts.` : " Votre score apparaîtra au prochain calcul du classement."}</small>{myVid && <span className="cg-me-v">{/* eslint-disable-next-line @next/next/no-img-element */}{myVid.thumbnail_url ? <img src={myVid.thumbnail_url} alt="" loading="lazy" /> : null}<i>{myVid.title}</i></span>}</div></div>
            : mine && mine.status === "rejected" ? <span className="tt-st rejected">Participation refusée</span>
            : vids.length === 0 ? <><p className="tt-msg" style={{ margin: 0 }}>Ajoutez d’abord une vidéo dans votre espace créateur.</p><Link className="tt-btn" href="/dashboard/contenus">Mes contenus</Link></>
            : <>
              {mine && mine.status === "pending" && <span className="tt-st pending">En attente de la confirmation du paiement</span>}
              {vids.filter((v) => tts[v.id] && recent(v)).length === 0
                ? <><p className="tt-msg" style={{ margin: 0 }}>Aucune vidéo TikTok avec statistiques. Dans « Mes contenus », ajoutez le lien de votre vidéo TikTok (sans connexion TikTok nécessaire) ou connectez TikTok.</p><Link className="tt-btn" href="/dashboard/contenus">Mes contenus</Link></>
                : <div className="tt-pick" role="radiogroup" aria-label="Choisir ma vidéo">
                    {vids.filter((v) => tts[v.id] && recent(v)).map((v) => {
                      const s = tts[v.id];
                      return (
                        <button type="button" key={v.id} role="radio" aria-checked={vid === v.id} className={"tt-pick-it" + (vid === v.id ? " on" : "")} onClick={() => setVid(v.id)}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {v.thumbnail_url ? <img src={v.thumbnail_url} alt="" loading="lazy" /> : <span className="ph" />}
                          <b>{v.title}</b>
                          <small>{fmt(Number(s.views))} vues · {fmt(Number(s.likes))} j’aime · {fmt(Number(s.shares))} partages</small>
                          {vid === v.id && <i className="ck" aria-hidden="true">Choisie</i>}
                        </button>
                      );
                    })}
                  </div>}
              <input type="tel" inputMode="numeric" autoComplete="tel" placeholder="Votre numéro Orange/Moov pour recevoir vos gains (ex. 76 00 00 00)" value={addr} onChange={(e) => setAddr(e.target.value)} />
              <label style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, fontSize: 13, color: "#dfe3ee" }}>
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ marginTop: 3 }} />
                <span>Je certifie être le propriétaire de cette vidéo. J’accepte que la propriété soit vérifiée avant tout versement de gains si je remporte ce challenge.</span>
              </label>
              <button className="tt-btn red" disabled={busy} onClick={join}>{busy ? "Envoi…" : c.entry_fee > 0 ? `Payer ${Number(c.entry_fee).toLocaleString("fr-FR")} FCFA avec Maya-Pay` : "Participer gratuitement"}</button>
              {payUrl && <a className="tt-btn" href={payUrl} target="_blank" rel="noopener noreferrer">Ouvrir la page de paiement</a>}
            </>}
          {msg && <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>}
        </div></div>
      )}
      {gains.length > 0 && <div className="tt-box"><b>Mes gains</b>{gains.map((g) => <div key={g.rank} style={{ fontSize: 13, marginTop: 6 }}>Place {g.rank} : {Number(g.amount).toLocaleString("fr-FR")} FCFA. {g.status === "paid" ? "Payé." : g.status === "to_pay" ? "Propriété vérifiée, paiement en cours." : "Vérification de la propriété en cours."}</div>)}</div>}

      <h2>Classement</h2>
      <small style={{ color: "var(--mut)", display: "block", margin: "-4px 0 8px" }}>Score = vues + 3 × j’aime + 5 × partages TikTok gagnés pendant le défi, actualisés automatiquement toutes les 30 minutes.</small>
      {rank.length === 0 && <p className="tt-msg">Aucun participant validé pour le moment.</p>}
      {podium.length > 0 && <div className="tt-cr">{podium.map((r) => (
        <Link key={r.video_id} href={`/video?id=${r.video_id}`} className="crown-card" style={{ borderColor: r.rank === 1 ? "#f5c542" : r.rank === 2 ? "#cfd6e4" : "#c98a52" }}>
          <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={52} />
          <div style={{ minWidth: 0 }}><span className="crown-tag">{r.rank === 1 ? "1ER" : r.rank === 2 ? "2E" : "3E"}</span>{isMe(r) && <span className="cg-you">VOUS</span>}
            <div style={{ fontWeight: 800, margin: "4px 0 2px" }}>{r.public_name}</div>
            <small style={{ color: "var(--mut)" }}>{fmt(r.score)} pts · {fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small></div>
        </Link>))}</div>}
      <div className="tt-box">{rank.slice(3).map((r) => (
        <Link key={r.video_id} className="rk-row" href={`/video?id=${r.video_id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <span className="rk-n">{r.rank}</span>
          <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={34} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.public_name}{isMe(r) && <span className="cg-you">VOUS</span>}</b><b style={{ color: "#f5c542" }}>{fmt(r.score)} pts</b></div>
            <small style={{ color: "var(--mut)" }}>{fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small>
            <div className="rk-bar"><i style={{ width: `${Math.max(4, (Number(r.score) / max) * 100)}%` }} /></div>
          </div></Link>))}
        {rank.length <= 3 && rank.length > 0 && <p className="tt-msg" style={{ margin: 0 }}>Les autres participants apparaîtront ici.</p>}
        <small style={{ color: "var(--mut)" }}>Points : 1 par vue, 3 par j’aime, 5 par partage, d’après les statistiques TikTok gagnées pendant la durée du challenge.</small>
      </div>

      {shown.length > 1 && <><h2>Autres challenges</h2><div className="tt-box">{shown.filter((x) => x.id !== c.id).map((x) => (
        <Link key={x.id} href={`/challenge?id=${x.id}`} className="rk-row" style={{ textDecoration: "none", color: "inherit" }}><b style={{ flex: 1 }}>{x.title}{x.category?.name && <span className="tt-cat-tag">{x.category.name}</span>}</b><span className={"tt-st " + (x.status === "active" ? "approved" : "pending")}>{x.status === "active" ? "En cours" : "Terminé"}</span></Link>))}</div></>}
    </Shell>
  );
}

// Vidéo de présentation du défi (TikTok ou YouTube), affichée avec le lecteur officiel
function ChallengeVideo({ url }: { url: string }) {
  let src: string | null = null; let tall = false;
  try {
    const u = new URL(url); const h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "tiktok.com") { const m = u.pathname.match(/\/video\/(\d+)/); if (m) { src = `https://www.tiktok.com/embed/v2/${m[1]}`; tall = true; } }
    else if (h === "youtu.be") src = `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    else if (h === "youtube.com") { const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed)\/([\w-]{6,})/)?.[1]; if (id) src = `https://www.youtube.com/embed/${id}`; }
  } catch { /* lien invalide */ }
  if (!src) return <p style={{ margin: "10px 0" }}><a className="tt-btn" href={url} target="_blank" rel="noopener noreferrer nofollow">Voir la vidéo du défi</a></p>;
  return (
    <div style={{ margin: "10px 0", display: "flex", justifyContent: "center" }}>
      <iframe title="Vidéo du défi" src={src} loading="lazy" allow="fullscreen; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
        style={{ width: "100%", maxWidth: tall ? 325 : 640, height: tall ? 575 : undefined, aspectRatio: tall ? undefined : "16 / 9", border: 0, borderRadius: 14 }} />
    </div>
  );
}

export default function ChallengePage() { return <Suspense fallback={null}><Inner /></Suspense>; }
