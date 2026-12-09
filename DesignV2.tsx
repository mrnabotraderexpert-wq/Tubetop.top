"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CROWN_SRC, CROWN_ALPHA_SRC } from "@/lib/crownImg";
import { Avatar, fmt, IcPlay, IcTrophy, IcCrown, IcTikTok, IcClock, IcGift } from "@/components/ui";

/* ───────── Données ───────── */
export type CrownRow = { crown: "king" | "queen"; creator_id: string; handle: string; public_name: string; avatar_url: string | null; score: number; views: number; likes: number; shares: number };

/** Miniature d'une vidéo de challenge : image du défi, sinon miniature YouTube, sinon rien (dégradé) */
function thumbOf(c: any): string | null {
  if (c.image_url) return c.image_url;
  try {
    const u = new URL(c.video_url ?? ""); const h = u.hostname.replace(/^www\.|^m\./, "");
    const id = h === "youtu.be" ? u.pathname.slice(1) : h === "youtube.com" ? (u.searchParams.get("v") ?? u.pathname.match(/\/(?:shorts|embed)\/([\w-]{6,})/)?.[1]) : null;
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  } catch { /* pas de miniature */ }
  return null;
}
const isTikTok = (u?: string) => /tiktok\.com/.test(u ?? "");
const left = (end: string, now: number) => { const s = Math.max(0, Math.floor((new Date(end).getTime() - now) / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), done: s === 0 }; };

/* ───────── Décor SVG ───────── */
const Mali = () => <svg className="v2-mali" viewBox="0 0 120 100" aria-hidden="true"><path d="M8 62 22 56 20 44 30 40 28 8 48 8 100 38 100 52 86 56 76 80 58 84 50 72 34 74 22 70z" fill="rgba(245,197,66,.06)" stroke="#ffd66b" strokeWidth="1.8" strokeLinejoin="round" /></svg>;
const Mosque = () => <svg className="v2-mosque" viewBox="0 0 220 120" aria-hidden="true" preserveAspectRatio="xMaxYMax meet"><g fill="currentColor"><path d="M0 120V92h22V70l6-10 6 10v22h14V56l8-14 8 14v36h18V40l10-24 10 24v52h18V62l8-12 8 12v30h22V80l6-8 6 8v12h22v28z" /><g opacity=".55"><rect x="104" y="6" width="2" height="12" /><rect x="54" y="30" width="2" height="12" /><rect x="156" y="40" width="2" height="10" /></g></g></svg>;
const Flag = () => <i className="v2-flag" aria-hidden="true"><b /><b /><b /></i>;

/* ───────── Héros (mockup : couronne sur podium + TikTok / YouTube) ───────── */
export function HeroV2({ king }: { king: CrownRow | null }) {
  const label = king ? (king.crown === "king" ? "ROI" : "REINE") + " DE LA SEMAINE" : "LE TRÔNE EST LIBRE";
  const art = (
    <div className="v2-art">
      <span className="v2-orb" aria-hidden="true" />
      <span className="v2-tile tk" aria-label="TikTok"><IcTikTok s={38} /></span>
      <span className="v2-tile yt" aria-label="YouTube"><IcPlay s={38} /></span>
      <span className="v2-tile cl" aria-hidden="true"><IcPlay s={22} /></span>
      <div className="v2-crownbox">
        <img className="v2-crown" src={CROWN_ALPHA_SRC} alt="" />
        <span className="v2-playdot" aria-hidden="true"><IcPlay s={30} /></span>
      </div>
      <div className="v2-pod" aria-hidden="true"><i /><i /><i /></div>
      <div className="v2-king">
        {king && <Avatar c={{ avatar_url: king.avatar_url, public_name: king.public_name } as any} size={34} />}
        <span><small>{label}</small>{king && <b>{king.public_name}</b>}</span>
      </div>
    </div>
  );
  return (
    <section className="v2-hero" aria-label="Présentation">
      <Mali /><Mosque />
      <div className="v2-txt">
        <Flag />
        <h1><em>La scène des</em><span>créateurs</span><mark>maliens</mark></h1>
        <p>Chaque semaine, le Mali couronne son Roi et sa Reine.<br />Participez avec votre vidéo. Remportez <b>la couronne.</b></p>
        <div className="v2-cta">
          <Link className="v2-btn gold" href="/dashboard/contenus"><IcTrophy s={22} /><span>Participer à la couronne</span><i>›</i></Link>
          <Link className="v2-btn ghost" href="/resultats"><IcPlay s={22} /><span>Voir les gagnants</span><i>›</i></Link>
        </div>
      </div>
      {king ? <Link href={`/creator?h=${encodeURIComponent(king.handle)}`} style={{ display: "contents" }}>{art}</Link> : art}
    </section>
  );
}

/* ───────── Animation d'accueil (muette, en boucle) ───────── */
export function IntroVideo() {
  return (
    <video autoPlay muted loop playsInline preload="metadata" poster="/couronne-poster.jpg" src="/couronne.mp4" aria-label="Animation de la couronne TUBETOP"
      style={{ display: "block", width: "100%", maxHeight: 150, aspectRatio: "2.4 / 1", objectFit: "cover", margin: "12px 0 0", borderRadius: 18 }} />
  );
}

/* ───────── Couronne : étapes, confiance, partage ───────── */
export function CrownSteps() {
  const [pool, setPool] = useState<number | null>(null);
  useEffect(() => { supabase.rpc("tubetop_crown_pools").then(({ data }: any) => { const p = (data ?? []).find((x: any) => x.currency === "XOF"); setPool(p ? Number(p.prize_pool) : null); }); }, []);
  const share = "https://wa.me/?text=" + encodeURIComponent("Qui sera le Roi ou la Reine de la semaine ? Participez sur https://tubetop.top");
  const steps: [string, string, string][] = [
    ["cam", "Connectez-vous", "et ajoutez votre vidéo."],
    ["wallet", "Payez votre participation", "de la semaine."],
    ["share", "Partagez votre vidéo", "et suivez les résultats."],
  ];
  return (
    <section className="v2-chs v2-how" aria-label="Comment participer">
      <div className="v2-sh"><h2>Comment gagner la couronne</h2><Link href="/conditions">Règlement →</Link></div>
      <ol className="hw-steps">
        {steps.map(([k, t, d], i) => (
          <li key={k}><span className="hw-n">{i + 1}</span><div><b>{t}</b><small>{d}</small></div><span className="hw-ic"><HowIc k={k} /></span></li>
        ))}
      </ol>
      {pool !== null && <div className="hw-pool"><span>Cagnotte de la semaine</span><b>{pool.toLocaleString("fr-FR")} <em>FCFA</em></b></div>}
      <div className="hw-split" aria-label="Répartition des frais de participation">
        <div className="gold"><b>70 %</b><span>à la cagnotte</span></div>
        <div className="blue"><b>30 %</b><span>à la plateforme</span></div>
      </div>
      <p className="hw-note">La cagnotte est partagée à parts égales entre les gagnants.</p>
      <p className="hw-score"><span>Score</span> vues + 3 × likes + 5 × partages</p>
      <div className="v2-cta">
        <a className="v2-btn gold sm" href={share} target="_blank" rel="noopener noreferrer"><span>Partager sur WhatsApp</span></a>
        <Link className="v2-btn ghost sm" href="/resultats"><span>Anciens gagnants</span></Link>
      </div>
    </section>
  );
}

function HowIc({ k }: { k: string }) {
  const p: Record<string, React.ReactNode> = {
    cam: <><rect x="3" y="5" width="13" height="14" rx="3" /><path d="M16 10.5l5-2.5v8l-5-2.5" /></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M16 14.5h2" /></>,
    share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6" /></>,
  };
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[k]}</svg>;
}

/* ───────── Challenges (vidéo, titre, récompense, compte à rebours) ───────── */
export function ChallengeRail() {
  const [rows, setRows] = useState<any[] | null>(null); const [pools, setPools] = useState<Record<string, any>>({}); const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    (async () => {
      const iso = new Date().toISOString();
      const { data } = await supabase.from("challenges").select("id,title,description,prize_text,starts_at,ends_at,entry_fee,status,created_at,sponsor_name,sponsor_amount,creator_user_id,launch_fee,launch_paid,image_url,links,video_url,sponsor_logo_url,category_id, category:challenge_categories(name)").eq("status", "active").lte("starts_at", iso).gt("ends_at", iso).order("ends_at", { ascending: true }).limit(8);
      const list = (data ?? []) as any[]; setRows(list);
      const res = await Promise.all(list.map((c) => supabase.rpc("tubetop_challenge_pool", { p_challenge: c.id })));
      setPools(Object.fromEntries(list.map((c, i) => { const d: any = res[i].data; return [c.id, Array.isArray(d) ? d[0] : d]; })));
    })();
  }, []);
  if (rows && rows.length === 0) return (
    <section className="v2-chs" id="challenges" aria-label="Challenges">
      <div className="v2-sh"><h2><i><IcTrophy s={18} /></i>Challenges en cours</h2><Link href="/lancer-un-defi">Lancer le mien →</Link></div>
      <div className="v2-empty"><span><IcTrophy s={46} /></span><div><b>Le prochain challenge arrive bientôt</b><small>Soyez le premier à lancer un défi et à remporter la cagnotte.</small></div><Link className="v2-btn gold sm" href="/lancer-un-defi"><span>Lancer mon défi</span><i>›</i></Link></div>
    </section>
  );
  return (
    <section className="v2-chs" id="challenges" aria-label="Challenges">
      <div className="v2-sh"><h2><i><IcTrophy s={18} /></i>Challenges en cours</h2><Link href="/challenge">Tous les challenges →</Link></div>
      <div className="v2-rail">
        {(rows ?? [null, null, null]).map((c, i) => {
          if (!c) return <div key={i} className="v2-ch sk" />;
          const t = left(c.ends_at, now); const th = thumbOf(c); const p = pools[c.id]; const total = Number(p?.pool_total ?? 0); const n = Number(p?.participants ?? 0);
          return (
            <Link key={c.id} href={`/challenge?id=${c.id}`} className={"v2-ch" + (i === 0 ? " hot" : "")}>
              <div className="v2-media">
                {th ? <img src={th} alt="" loading="lazy" /> : <span className="v2-nomedia">{isTikTok(c.video_url) ? <IcTikTok s={44} /> : <IcCrown s={46} />}</span>}
                {c.video_url && <span className="v2-play"><IcPlay s={26} /></span>}
                {c.category?.name && <em className="v2-cat">{c.category.name}</em>}
                {i === 0 && <em className="v2-flame">★ À LA UNE</em>}
                <span className="v2-time"><IcClock s={13} />{t.d > 0 ? `${t.d} j ${t.h} h` : `${t.h} h ${t.m} min`}</span>
              </div>
              <div className="v2-body">
                <h3>{c.title}</h3>
                <div className="v2-prize"><IcGift s={20} /><div><small>Récompense</small><b>{c.prize_text || `${total.toLocaleString("fr-FR")} FCFA`}</b></div></div>
                <div className="v2-meta"><span>{n} participant{n > 1 ? "s" : ""}</span><span>{Number(c.entry_fee) > 0 ? `${Number(c.entry_fee).toLocaleString("fr-FR")} FCFA` : "Gratuit"}</span></div>
                {(c.sponsor_logo_url || c.sponsor_name) && <div className="v2-spn"><small>Offert par</small>{c.sponsor_logo_url ? <img src={c.sponsor_logo_url} alt={c.sponsor_name ?? "Sponsor"} /> : <b>{c.sponsor_name}</b>}</div>}
                <span className="v2-go">Relever le défi <i>›</i></span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ───────── Roi & Reine de la semaine (grande couronne) ───────── */
function Throne({ r, kind }: { r: CrownRow | null; kind: "king" | "queen" }) {
  const tag = kind === "king" ? "ROI" : "REINE";
  const body = (
    <>
      <div className="v2-tcrown"><img src={CROWN_SRC} alt="" /><span className="v2-ring"><Avatar c={{ avatar_url: r?.avatar_url, public_name: r?.public_name ?? "?" } as any} size={104} /></span></div>
      <span className="v2-ribbon">{tag} DE LA SEMAINE</span>
      {r ? <><h3>{r.public_name}</h3><div className="v2-score"><b>{fmt(r.score)}</b> pts</div><small>{fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small></>
         : <><h3>Trône libre</h3><small>Participez pour devenir {kind === "king" ? "le Roi" : "la Reine"} de la semaine.</small></>}
    </>
  );
  return r ? <Link className="v2-throne" href={`/creator?h=${encodeURIComponent(r.handle)}`}>{body}</Link> : <div className="v2-throne empty">{body}</div>;
}
export function CrownDuo({ crowns }: { crowns: CrownRow[] }) {
  const best = (k: "king" | "queen") => [...crowns].filter((c) => c.crown === k).sort((a, b) => Number(b.score) - Number(a.score))[0] ?? null;
  return <div className="v2-duo"><Throne r={best("king")} kind="king" /><Throne r={best("queen")} kind="queen" /></div>;
}

/* ───────── Styles ───────── */
export const DESIGN_V2_CSS = `
.v2-hero{position:relative;overflow:hidden;margin:16px 0 0;border-radius:28px;padding:26px 22px 0;display:grid;grid-template-columns:1.05fr 1fr;align-items:center;min-height:560px;isolation:isolate;
background:radial-gradient(600px 420px at 70% 62%,rgba(255,196,60,.28),transparent 66%),radial-gradient(700px 480px at 100% 0,rgba(122,60,255,.5),transparent 62%),radial-gradient(520px 380px at 0 100%,rgba(29,107,255,.4),transparent 62%),linear-gradient(160deg,#060a24,#0b0b34 55%,#050a22);
border:1px solid rgba(255,214,107,.28);box-shadow:0 0 0 1px rgba(122,60,255,.25),0 30px 80px -30px rgba(122,60,255,.55)}
.v2-hero::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.7;background-image:radial-gradient(1.4px 1.4px at 14% 22%,#fff9,transparent),radial-gradient(1.2px 1.2px at 40% 12%,#fff8,transparent),radial-gradient(1.6px 1.6px at 66% 30%,#ffe28aaa,transparent),radial-gradient(1.2px 1.2px at 88% 16%,#fff8,transparent),radial-gradient(1.4px 1.4px at 8% 62%,#ffe28a99,transparent),radial-gradient(1.2px 1.2px at 92% 58%,#fff7,transparent)}
.v2-mali{position:absolute;left:14px;top:14px;width:clamp(70px,11vw,120px);filter:drop-shadow(0 0 10px rgba(255,214,107,.7));opacity:.9;z-index:0}
.v2-mosque{position:absolute;right:0;bottom:0;width:min(46%,420px);height:58%;color:rgba(196,120,70,.34);z-index:0;-webkit-mask-image:linear-gradient(0deg,#000 40%,transparent);mask-image:linear-gradient(0deg,#000 40%,transparent)}
.v2-txt{position:relative;z-index:2;padding:46px 0 34px}
.v2-flag{display:flex;width:104px;height:9px;border-radius:99px;overflow:hidden;margin:0 0 14px;transform:skewX(-24deg);box-shadow:0 0 14px rgba(255,214,107,.5)}.v2-flag b{flex:1}.v2-flag b:nth-child(1){background:#14b04a}.v2-flag b:nth-child(2){background:#fcd116}.v2-flag b:nth-child(3){background:#ef2b2d}
.v2-hero h1{margin:0 0 16px;font-weight:900;letter-spacing:-1.5px;line-height:.98;font-size:clamp(36px,6vw,72px);text-shadow:0 6px 30px rgba(0,0,0,.55)}
.v2-hero h1 em{display:block;font-style:normal;font-size:.62em;font-weight:800;letter-spacing:-.5px;color:#eef2ff}
.v2-hero h1 span{display:block;font-style:italic;background:linear-gradient(180deg,#fff,#b9c4e6);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.v2-hero h1 mark{display:inline-block;margin-top:6px;padding:0 .28em .06em;font-style:italic;color:#1a1100;background:linear-gradient(100deg,#ffe28a,#ffc21a 55%,#f2a900);border-radius:6px;transform:rotate(-2deg);box-shadow:0 10px 30px rgba(255,194,26,.5),inset 0 -3px 0 rgba(0,0,0,.12)}
.v2-hero p{margin:0 0 24px;font-size:clamp(15px,1.7vw,19px);line-height:1.5;color:#e8edff;max-width:470px}.v2-hero p b{color:#ffd66b}
.v2-cta{display:flex;flex-direction:column;gap:12px;max-width:430px}
.v2-btn{display:flex;align-items:center;gap:12px;min-height:56px;padding:0 20px;border-radius:999px;font-weight:800;font-size:17px;transition:transform .18s,box-shadow .25s,filter .2s}
.v2-btn span{flex:1;text-align:center}.v2-btn i{font-style:normal;font-size:28px;line-height:1;font-weight:400}
.v2-btn.gold{color:#1a1100;background:linear-gradient(180deg,#ffe58f,#ffc61f 55%,#f0a500);box-shadow:0 10px 34px rgba(255,194,26,.5),inset 0 2px 0 rgba(255,255,255,.55)}
.v2-btn.ghost{color:#fff;background:rgba(8,10,40,.75);border:1.5px solid #ffd66b;box-shadow:0 0 22px rgba(255,214,107,.18),inset 0 0 20px rgba(122,60,255,.18)}.v2-btn.ghost svg{color:#ffd66b}
.v2-btn:hover{transform:translateY(-2px);filter:brightness(1.06)}.v2-btn.sm{min-height:46px;font-size:15px;padding:0 18px;display:inline-flex;max-width:none}
.v2-art{position:relative;z-index:1;align-self:stretch;min-height:440px}
.v2-orb{position:absolute;left:50%;top:44%;width:92%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,rgba(255,200,70,.4),rgba(122,60,255,.18) 50%,transparent 70%)}
.v2-crownbox{position:absolute;left:50%;top:6%;width:min(430px,86%);transform:translateX(-50%)}
.v2-crown{display:block;width:100%;height:auto;mix-blend-mode:screen;filter:drop-shadow(0 0 30px rgba(255,194,26,.9)) drop-shadow(0 0 70px rgba(255,150,0,.5))}
.v2-playdot{position:absolute;left:50%;top:50%;width:25%;aspect-ratio:1;transform:translate(-50%,-34%);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;background:radial-gradient(circle at 35% 30%,#2a2a3c,#06060d);box-shadow:0 0 0 4px #ffc61f,0 0 26px rgba(255,194,26,.9)}
.v2-pod{position:absolute;left:50%;bottom:34px;width:112%;transform:translateX(-50%);height:120px;pointer-events:none}
.v2-pod i{position:absolute;left:50%;transform:translateX(-50%);border-radius:50%}
.v2-pod i:nth-child(1){bottom:0;width:100%;height:64px;background:radial-gradient(ellipse at 50% 30%,#3a2a6a,#0b0b30 70%);box-shadow:0 -3px 0 #ffd66b,0 0 50px rgba(255,194,26,.5)}
.v2-pod i:nth-child(2){bottom:20px;width:76%;height:50px;background:radial-gradient(ellipse at 50% 30%,#4b3a9a,#0e0e3a 70%);box-shadow:0 -3px 0 #ffe28a,0 0 30px rgba(122,60,255,.7)}
.v2-pod i:nth-child(3){bottom:40px;width:52%;height:38px;background:radial-gradient(ellipse at 50% 20%,#ffe9a0,#f0a500 70%);box-shadow:0 0 36px rgba(255,194,26,.8)}
.v2-king{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:8px;padding:6px 14px 6px 8px;border-radius:99px;background:rgba(6,8,30,.82);border:1px solid rgba(255,214,107,.55);backdrop-filter:blur(8px);white-space:nowrap}
.v2-king small{display:block;font-size:10px;font-weight:800;letter-spacing:.12em;color:#ffd66b}.v2-king b{display:block;font-size:14px}
.v2-tile{position:absolute;z-index:3;width:clamp(58px,8vw,92px);aspect-ratio:1;border-radius:24%;display:flex;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(0,0,0,.6),0 0 30px var(--g)}
.v2-tile.tk{left:2%;top:46%;--g:rgba(60,220,255,.5);transform:rotate(-9deg);background:linear-gradient(145deg,#1a1b26,#000);border:1px solid rgba(255,255,255,.2)}.v2-tile.tk svg{filter:drop-shadow(2px 2px 0 #ff2d55) drop-shadow(-2px -2px 0 #25f4ee);color:#fff}
.v2-tile.yt{right:2%;top:36%;--g:rgba(255,40,60,.55);transform:rotate(10deg);background:linear-gradient(145deg,#ff4a5a,#c40018);color:#fff}
.v2-tile.cl{left:6%;top:70%;width:clamp(44px,6vw,64px);--g:rgba(122,60,255,.6);transform:rotate(-10deg);background:linear-gradient(145deg,#1c2a6a,#0a1038);border:1px solid rgba(255,255,255,.25);color:#fff}
@media(prefers-reduced-motion:no-preference){.v2-crown{animation:v2f 3.6s ease-in-out infinite}.v2-tile.tk{animation:v2t 5s ease-in-out infinite}.v2-tile.yt{animation:v2t2 5.6s ease-in-out infinite}.v2-orb{animation:v2o 4s ease-in-out infinite}
@keyframes v2f{50%{transform:translateY(-9px)}}@keyframes v2t{50%{transform:rotate(-9deg) translateY(-9px)}}@keyframes v2t2{50%{transform:rotate(10deg) translateY(-9px)}}@keyframes v2o{50%{opacity:.7}}}

/* sections */
.v2-sh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:30px 0 14px}.v2-sh h2{margin:0;display:flex;align-items:center;gap:10px;font-size:clamp(20px,2.4vw,28px)}
.v2-sh h2 i{width:36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#1a1100;background:linear-gradient(180deg,#ffe58f,#f0a500);box-shadow:0 0 20px rgba(255,194,26,.55)}
.v2-sh a{color:#ffd66b;font-weight:700;font-size:14px;white-space:nowrap}
.v2-rail{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 2px 14px;margin:0 -2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.v2-rail::-webkit-scrollbar{display:none}
.v2-ch{flex:0 0 min(340px,82%);scroll-snap-align:start;display:flex;flex-direction:column;border-radius:24px;overflow:hidden;position:relative;background:linear-gradient(170deg,rgba(34,26,92,.85),rgba(7,9,32,.96));border:1px solid rgba(150,130,255,.32);box-shadow:0 24px 50px -26px rgba(0,0,0,.95);transition:transform .22s,box-shadow .25s,border-color .25s}
.v2-ch:hover{transform:translateY(-5px);border-color:#ffd66b;box-shadow:0 28px 56px -22px rgba(255,194,26,.4)}.v2-ch.hot{flex-basis:min(400px,86%);border-color:rgba(255,214,107,.65);box-shadow:0 0 44px rgba(255,194,26,.22),0 24px 50px -26px #000}
.v2-ch.sk{min-height:380px;background:linear-gradient(110deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:v2s 1.4s linear infinite}@keyframes v2s{to{background-position:-200% 0}}
.v2-media{position:relative;aspect-ratio:16/10;background:radial-gradient(circle at 30% 20%,#3b2a8a,#0a0b30);overflow:hidden}.v2-media img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s}.v2-ch:hover .v2-media img{transform:scale(1.07)}
.v2-media::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.28),transparent 35%,rgba(5,6,24,.9));pointer-events:none}
.v2-nomedia{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#ffd66b;filter:drop-shadow(0 0 16px rgba(255,194,26,.6))}
.v2-play{position:absolute;z-index:2;left:50%;top:50%;width:58px;height:58px;transform:translate(-50%,-50%);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#1a1100;background:linear-gradient(180deg,#ffe58f,#f0a500);box-shadow:0 0 0 6px rgba(255,255,255,.14),0 10px 30px rgba(0,0,0,.6);transition:transform .2s}.v2-ch:hover .v2-play{transform:translate(-50%,-50%) scale(1.1)}
.v2-media em{position:absolute;z-index:2;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.08em;padding:5px 11px;border-radius:99px}
.v2-cat{left:12px;top:12px;background:rgba(6,8,30,.8);color:#fff;border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(6px)}.v2-flame{right:12px;top:12px;color:#1a1100;background:linear-gradient(90deg,#ffe28a,#ffc21a)}
.v2-time{position:absolute;z-index:2;left:12px;bottom:12px;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;padding:5px 11px;border-radius:99px;background:rgba(255,31,61,.88)}
.v2-body{padding:16px 18px 18px;display:flex;flex-direction:column;gap:12px;flex:1}.v2-body h3{margin:0;font-size:19px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.v2-prize{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:16px;color:#ffd66b;background:linear-gradient(135deg,rgba(255,194,26,.18),rgba(122,60,255,.14));border:1px solid rgba(255,214,107,.4)}
.v2-prize small{display:block;color:#d9def5;font-size:12px}.v2-prize b{display:block;font-size:20px;line-height:1.1;color:#ffe28a;text-shadow:0 0 16px rgba(255,194,26,.5)}
.v2-meta{display:flex;justify-content:space-between;gap:8px;font-size:13px;color:#b7c0e6}.v2-meta span:last-child{color:#fff;font-weight:700}
.v2-spn{display:flex;align-items:center;gap:10px;font-size:12px;color:#b7c0e6}.v2-spn img{height:28px;width:auto;max-width:110px;object-fit:contain;background:#fff;border-radius:8px;padding:3px 8px}
.v2-go{margin-top:auto;display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;border-radius:99px;font-weight:800;color:#1a1100;background:linear-gradient(180deg,#ffe58f,#ffc61f 55%,#f0a500);box-shadow:0 8px 24px rgba(255,194,26,.35)}.v2-go i{font-style:normal;font-size:22px}
.v2-empty{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:22px;border-radius:24px;border:1px dashed rgba(255,214,107,.5);background:linear-gradient(135deg,rgba(255,194,26,.1),rgba(122,60,255,.12))}.v2-empty>span{color:#ffd66b;filter:drop-shadow(0 0 14px rgba(255,194,26,.6))}.v2-empty div{flex:1;min-width:200px}.v2-empty b{display:block;font-size:18px}.v2-empty small{color:#b7c0e6}

/* Roi & Reine */
.v2-duo{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:10px 0 8px}
.v2-throne{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:6px 14px 20px;border-radius:26px;overflow:hidden;border:1px solid rgba(255,214,107,.55);background:radial-gradient(320px 220px at 50% 14%,rgba(255,194,26,.3),transparent 70%),linear-gradient(170deg,rgba(40,28,100,.85),rgba(7,9,32,.96));box-shadow:0 0 44px rgba(255,194,26,.16),0 24px 50px -26px #000;transition:transform .22s,box-shadow .25s}
a.v2-throne:hover{transform:translateY(-4px);box-shadow:0 0 60px rgba(255,194,26,.34),0 28px 56px -24px #000}.v2-throne.empty{opacity:.85;border-style:dashed}
.v2-tcrown{position:relative;width:min(190px,100%);padding-top:78px;margin-top:-4px}.v2-tcrown img{position:absolute;top:0;left:50%;width:128px;transform:translateX(-50%);mix-blend-mode:screen;filter:drop-shadow(0 0 16px rgba(255,194,26,.95));z-index:2}
.v2-ring{display:inline-block;border-radius:50%;padding:4px;background:conic-gradient(from 30deg,#fff1b0,#f5c542,#a86a00,#ffe28a,#f5c542,#fff1b0);box-shadow:0 0 38px rgba(255,194,26,.6)}.v2-ring .tt-av{border:3px solid #0a0b30}
.v2-ribbon{margin-top:10px;padding:6px 18px;font-size:12px;font-weight:900;letter-spacing:.1em;color:#2a1700;background:linear-gradient(180deg,#ffe9a0,#ffc21a 60%,#e09a00);border-radius:6px;transform:rotate(-2deg);box-shadow:0 6px 18px rgba(255,194,26,.4)}
.v2-throne h3{margin:8px 0 0;font-size:22px}.v2-score{font-size:15px;color:#ffe28a}.v2-score b{font-size:28px;line-height:1}.v2-throne small{color:#b7c0e6}

@media(max-width:900px){
 .v2-hero{grid-template-columns:1fr;padding:18px 16px 0;min-height:0;border-radius:24px}
 .v2-txt{padding:54px 0 4px}.v2-mali{left:12px;top:12px}.v2-mosque{height:34%;width:62%;top:150px;bottom:auto}
 .v2-hero h1{font-size:clamp(36px,11vw,56px)}.v2-cta{max-width:none}.v2-art{min-height:400px;margin-top:6px}
 .v2-crownbox{width:min(360px,86%)}.v2-tile.tk{top:40%}.v2-tile.yt{top:30%}
 .v2-ch,.v2-ch.hot{flex-basis:84%}.v2-duo{gap:10px}.v2-throne{padding:4px 8px 16px}.v2-tcrown{padding-top:66px}.v2-tcrown img{width:104px}.v2-throne h3{font-size:17px}.v2-ribbon{font-size:10px;padding:5px 10px}
}
@media(max-width:380px){.v2-btn{font-size:15px;min-height:52px}.v2-duo{grid-template-columns:1fr}}

.v2-how{position:relative;padding:clamp(16px,4vw,26px);border-radius:26px;overflow:hidden;border:1px solid rgba(255,214,107,.4);background:radial-gradient(420px 220px at 100% 0,rgba(255,194,26,.16),transparent 70%),radial-gradient(360px 240px at 0 100%,rgba(61,160,255,.18),transparent 70%),linear-gradient(170deg,rgba(26,20,78,.88),rgba(6,9,30,.96));box-shadow:0 0 0 1px rgba(61,160,255,.18),0 18px 44px -18px rgba(0,0,0,.9),0 0 36px rgba(122,60,255,.22),inset 0 1px 0 rgba(255,255,255,.08)}
.v2-how::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,transparent,#ffd66b,#3da0ff,transparent);opacity:.9}
.v2-how .v2-sh{margin:0 0 16px;align-items:flex-start}
.v2-how .v2-sh h2{font-size:clamp(19px,5.4vw,28px);line-height:1.2}
.v2-how .v2-sh a{flex:none;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,214,107,.55);background:rgba(255,194,26,.08);font-size:13px}
.hw-steps{list-style:none;margin:0 0 16px;padding:0;position:relative;display:flex;flex-direction:column;gap:10px}
.hw-steps::before{content:"";position:absolute;left:21px;top:22px;bottom:22px;width:2px;background:linear-gradient(180deg,#ffd66b,rgba(61,160,255,.5));opacity:.55}
.hw-steps li{position:relative;display:flex;align-items:center;gap:14px;padding:11px 14px 11px 11px;border-radius:18px;border:1px solid rgba(70,130,255,.3);background:linear-gradient(135deg,rgba(14,24,74,.75),rgba(6,10,36,.8))}
.hw-n{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;font-weight:900;font-size:15px;color:#1a1100;background:linear-gradient(180deg,#ffe58f,#f0a500);box-shadow:0 0 16px rgba(255,194,26,.55)}
.hw-steps li div{flex:1;min-width:0;line-height:1.35}.hw-steps li b{display:block;font-size:16px;color:#fff}.hw-steps li small{display:block;font-size:13.5px;color:#b7c0e6}
.hw-ic{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;color:var(--cy);border:1px solid rgba(61,160,255,.45);background:rgba(61,160,255,.1)}
.hw-pool{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 14px;padding:12px 16px;border-radius:16px;border:1.5px solid rgba(255,214,107,.7);background:linear-gradient(180deg,rgba(6,10,36,.95),rgba(14,26,72,.9));box-shadow:0 0 22px rgba(245,197,66,.22),inset 0 0 18px rgba(61,160,255,.14)}
.hw-pool span{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#cfe0ff}
.hw-pool b{font-size:clamp(22px,6.4vw,32px);font-weight:900;color:#fff}.hw-pool em{font-style:italic;color:#ffd66b}
.hw-split{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hw-split div{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 8px;border-radius:16px;text-align:center}
.hw-split b{font-size:clamp(26px,8vw,36px);font-weight:900;line-height:1}.hw-split span{font-size:12.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}
.hw-split .gold{border:1.5px solid rgba(255,214,107,.7);background:linear-gradient(180deg,rgba(255,194,26,.18),rgba(255,194,26,.05))}.hw-split .gold b{color:#ffd66b}.hw-split .gold span{color:#ffe9a6}
.hw-split .blue{border:1.5px solid rgba(61,160,255,.65);background:linear-gradient(180deg,rgba(61,160,255,.18),rgba(61,160,255,.05))}.hw-split .blue b{color:#7cc0ff}.hw-split .blue span{color:#cfe6ff}
.hw-note{margin:12px 0 8px;text-align:center;font-size:14px;color:#dfe3ee}
.hw-score{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:0 0 16px;padding:9px 12px;border-radius:999px;border:1px dashed rgba(255,214,107,.5);background:rgba(255,194,26,.06);text-align:center;font-size:13.5px;font-weight:600;color:#fff}
.hw-score span{padding:2px 9px;border-radius:999px;font-size:11px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#1a1100;background:linear-gradient(90deg,#ffe28a,#ffc21a)}
.v2-how .v2-cta{max-width:none;flex-direction:row;flex-wrap:wrap}.v2-how .v2-cta .v2-btn{flex:1 1 220px;justify-content:center}

/* ── Héros plus compact, premium et moderne (couronne sans fond noir, tailles réduites) ── */
.v2-hero{min-height:470px;padding:22px 22px 0;border-radius:26px;border-color:rgba(255,214,107,.34);box-shadow:0 0 0 1px rgba(122,60,255,.22),0 26px 70px -30px rgba(122,60,255,.55),inset 0 1px 0 rgba(255,255,255,.1),inset 0 0 70px rgba(29,107,255,.1)}
.v2-hero h1{font-size:clamp(32px,5vw,58px);letter-spacing:-1.2px;margin-bottom:12px}
.v2-hero p{font-size:clamp(14px,1.5vw,17px);margin-bottom:18px}
.v2-txt{padding:38px 0 26px}
.v2-btn{min-height:50px;font-size:15.5px;padding:0 18px;box-shadow:none}.v2-btn i{font-size:22px}
.v2-btn.gold{box-shadow:0 8px 26px rgba(255,194,26,.4),inset 0 2px 0 rgba(255,255,255,.55)}
.v2-btn.ghost{background:linear-gradient(180deg,rgba(14,18,60,.8),rgba(8,10,40,.8));border-width:1px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
.v2-cta{gap:10px;max-width:400px}
.v2-art{min-height:370px}
.v2-crownbox{top:4%;width:min(330px,74%)}
.v2-crown{mix-blend-mode:normal;filter:drop-shadow(0 0 16px rgba(255,194,26,.6)) drop-shadow(0 0 40px rgba(255,150,0,.32))}
.v2-playdot{width:21%}
.v2-pod{bottom:30px;height:96px;width:100%}
.v2-pod i:nth-child(1){height:50px;box-shadow:0 -2px 0 rgba(255,214,107,.9),0 0 36px rgba(255,194,26,.35)}
.v2-pod i:nth-child(2){bottom:16px;height:40px;box-shadow:0 -2px 0 rgba(255,226,138,.9),0 0 24px rgba(122,60,255,.55)}
.v2-pod i:nth-child(3){bottom:31px;height:30px;box-shadow:0 0 28px rgba(255,194,26,.6)}
.v2-tile{width:clamp(44px,6vw,66px);border-radius:26%;box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 22px var(--g)}
.v2-tile svg{width:62%;height:62%}.v2-tile.cl{width:clamp(34px,4.6vw,48px)}
.v2-king{padding:5px 12px 5px 7px;background:rgba(6,8,30,.7);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
@media(max-width:900px){
 .v2-hero{padding:14px 14px 0;border-radius:22px;min-height:0}
 .v2-txt{padding:46px 0 2px}
 .v2-hero h1{font-size:clamp(29px,9vw,40px);margin-bottom:10px}
 .v2-hero p{font-size:14px;line-height:1.45;margin-bottom:14px}
 .v2-btn{min-height:46px;font-size:15px}.v2-cta{max-width:none;gap:9px}
 .v2-art{min-height:250px;margin-top:4px}
 .v2-crownbox{width:min(210px,58%);top:2%}
 .v2-tile{width:clamp(38px,11vw,48px)}.v2-tile.tk{left:7%;top:30%}.v2-tile.yt{right:7%;top:22%}.v2-tile.cl{left:15%;top:62%;width:clamp(30px,8.5vw,38px)}
 .v2-pod{bottom:26px;height:72px}.v2-pod i:nth-child(1){height:38px}.v2-pod i:nth-child(2){bottom:12px;height:30px}.v2-pod i:nth-child(3){bottom:23px;height:22px}
 .v2-king small{font-size:9px}.v2-king b{font-size:13px}
}
`;
