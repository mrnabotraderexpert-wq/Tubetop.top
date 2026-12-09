"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Shell, Avatar, fmt, LaunchCta, AdSlot } from "@/components/ui";

type Row = Record<string, any>;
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

function Inner() {
  const wanted = useSearchParams().get("id");
  const now = useNow();
  const [list, setList] = useState<Row[] | undefined>(undefined); const [rank, setRank] = useState<Row[]>([]);
  const [cat, setCat] = useState(""); const [uid, setUid] = useState<string | null>(null); const [vids, setVids] = useState<Row[]>([]); const [mine, setMine] = useState<Row | null>(null);
  const [pool, setPool] = useState<Row | null>(null); const [addr, setAddr] = useState(""); const [consent, setConsent] = useState(false); const [payUrl, setPayUrl] = useState(""); const [gains, setGains] = useState<Row[]>([]);
  const [tts, setTts] = useState<Record<string, Row>>({}); const [vid, setVid] = useState(""); const [ref, setRef] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);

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
    const { data: e } = await supabase.from("challenge_entries").select("status").eq("challenge_id", c.id).eq("user_id", u).maybeSingle(); setMine(e as Row | null);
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
  async function join() {
    if (!c || !vid) return setMsg("Choisissez une vidéo.");
    if (!consent) return setMsg(ERR.consent_required);
    setBusy(true); setMsg("");
    if (c.entry_fee > 0) {
      const num = phone8(addr);
      if (!num) { setBusy(false); return setMsg(ERR.bad_address); }
      const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "challenge_create", challenge_id: c.id, video_id: vid, address: num, consent: true } });
      setBusy(false);
      if (error) return setMsg(await fnError(error));
      if (data?.pay_url) { setPayUrl(data.pay_url); setMsg("Ouvrez la page de paiement, payez, puis revenez ici : votre participation sera validée automatiquement."); }
      return loadChallenge();
    }
    const { error } = await supabase.rpc("tubetop_join_challenge", { p_challenge: c.id, p_video: vid, p_address: addr.trim(), p_consent: true });
    setBusy(false);
    if (error) return setMsg(explain(error.message));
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
  return (
    <Shell>
      <style>{`.ch-hero{border-radius:26px!important;background:radial-gradient(420px 260px at 90% 0,rgba(255,194,26,.2),transparent 70%),linear-gradient(170deg,rgba(40,28,100,.85),rgba(7,9,32,.96))!important;border:1px solid rgba(255,214,107,.5)!important}
.ch-hero h1{font-size:clamp(26px,4vw,40px)!important;letter-spacing:-.5px;line-height:1.1}.ch-tag{background:linear-gradient(90deg,#ffe28a,#ffc21a)!important;color:#1a1100!important}
.ch-img{max-height:320px!important;border-radius:20px!important;box-shadow:0 18px 40px -18px #000}
.ch-cd div{min-width:68px!important;background:linear-gradient(180deg,rgba(255,194,26,.16),rgba(122,60,255,.14))!important;border-color:rgba(255,214,107,.45)!important}.ch-cd b{color:#ffe28a;font-size:28px!important}`}</style>
      <AdSlot placement="category_banner" />
      <LaunchCta />
      {filterBar}
      <div className="tt-box ch-hero">
        <span className="ch-tag">{c.status === "closed" || t.done ? "CHALLENGE TERMINÉ" : "CHALLENGE EN COURS"}</span>{c.category?.name && <span className="tt-cat-tag">{c.category.name}</span>}
        <h1 style={{ margin: "8px 0", fontSize: 26 }}>{c.title}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.image_url && <img className="ch-img" src={c.image_url} alt="" loading="lazy" />}
        {c.description && <p style={{ color: "#dfe3ee", whiteSpace: "pre-line" }}>{c.description}</p>}
        {c.video_url && <ChallengeVideo url={c.video_url} />}
        {(c.sponsor_logo_url || c.sponsor_name) && <div className="ch-sp"><span>OFFERT PAR</span>{/* eslint-disable-next-line @next/next/no-img-element */}{c.sponsor_logo_url && <img src={c.sponsor_logo_url} alt={c.sponsor_name ?? "Sponsor"} loading="lazy" />}{c.sponsor_name && <b>{c.sponsor_name}</b>}</div>}
        <p style={{ margin: "6px 0" }}>Participation : <b>{fee(c.entry_fee)}</b>{c.prize_text ? <> · Récompense : <b>{c.prize_text}</b></> : null}</p>
        {open && <div className="ch-cd">{([["j", t.d], ["h", t.h], ["min", t.m], ["s", t.s]] as [string, number][]).map(([l, n]) => <div key={l}><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}</div>}
      </div>

      <div className="tt-box" style={{ borderColor: "rgba(245,197,66,.5)" }}>
        <span className="crown-tag">CAGNOTTE PUBLIQUE</span>
        <div style={{ fontSize: 32, fontWeight: 800, margin: "8px 0 2px" }}>{Number(pool?.pool_total ?? 0).toLocaleString("fr-FR")} FCFA</div>
        <small style={{ color: "var(--mut)" }}>{Number(pool?.participants ?? 0)} participant(s) validé(s). {c.entry_fee > 0 ? (c.creator_user_id ? "50 % des participations alimentent la cagnotte, 20 % reviennent au créateur du défi, 30 % servent à l’entretien de la plateforme." : "70 % des participations alimentent la cagnotte, 30 % servent à l’entretien de la plateforme.") : "Participation gratuite."}{Number(pool?.sponsor_amount ?? 0) > 0 ? ` Cagnotte sponsorisée${c.sponsor_name ? " par " + c.sponsor_name : ""} : ${Number(pool?.sponsor_amount).toLocaleString("fr-FR")} FCFA ajoutés.` : ""} Répartition entre les trois premiers : 50 %, 30 % et 20 %.</small>
      </div>
      {open && (
        <div className="tt-box"><div className="tt-form">
          <b>Participer avec une vidéo</b>
          {!uid ? <Link className="tt-btn red" href="/dashboard/contenus">Se connecter pour participer</Link>
            : mine && mine.status === "approved" ? <span className="tt-st approved">Votre participation est validée</span>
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
          <div style={{ minWidth: 0 }}><span className="crown-tag">{r.rank === 1 ? "1ER" : r.rank === 2 ? "2E" : "3E"}</span>
            <div style={{ fontWeight: 800, margin: "4px 0 2px" }}>{r.public_name}</div>
            <small style={{ color: "var(--mut)" }}>{fmt(r.score)} pts · {fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small></div>
        </Link>))}</div>}
      <div className="tt-box">{rank.slice(3).map((r) => (
        <Link key={r.video_id} className="rk-row" href={`/video?id=${r.video_id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <span className="rk-n">{r.rank}</span>
          <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={34} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.public_name}</b><b style={{ color: "#f5c542" }}>{fmt(r.score)} pts</b></div>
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
