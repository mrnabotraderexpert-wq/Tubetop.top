"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { section, mostFollowed, newCreators, getCountryNames, type Video, type Creator } from "@/lib/catalog";
import { supabase } from "@/lib/supabase";
import { CROWN_SRC } from "@/lib/crownImg";
import { Shell, VideoCard, CreatorCard, Avatar, fmt, IcPlay, IcTrophy, IcCrown, IcClock, IcGift, IcTikTok, IcChart } from "@/components/ui";

const ROWS: [string, string, string][] = [
  ["global_trending", "Tendances mondiales", "Tendances mondiales"],
  ["youtube_popular", "Vidéos YouTube populaires", "Les vidéos YouTube populaires"],
  ["tiktok_discover", "Publications TikTok à découvrir", "Les publications TikTok à découvrir"],
  ["african_creators", "Contenus africains", "Contenus africains"],
  ["editors_choice", "Le choix de l’équipe", "Le choix de l’équipe"],
  ["recently_added", "Ajoutés récemment", "Ajoutés récemment"],
];

type Crown = { crown: "king" | "queen"; creator_id: string; handle: string; public_name: string; avatar_url: string | null; country_code: string | null; views: number; likes: number; shares: number; score: number };

const HOME_CSS = `
/* HERO */
.hx{position:relative;display:grid;grid-template-columns:1.05fr 1fr;align-items:center;gap:10px;margin:18px 0 0;padding:34px 34px 0;border-radius:26px;border:1px solid rgba(61,160,255,.35);overflow:hidden;min-height:440px;
background:radial-gradient(520px 360px at 72% 40%,rgba(255,200,60,.22),transparent 65%),radial-gradient(700px 420px at 90% 20%,rgba(29,107,255,.45),transparent 65%),linear-gradient(135deg,#050c26,#040a1c);box-shadow:0 0 0 1px rgba(61,160,255,.2),0 0 60px rgba(29,107,255,.22)}
.hx::before{content:"";position:absolute;inset:0;background-image:radial-gradient(1.4px 1.4px at 12% 18%,#fff8,transparent),radial-gradient(1.2px 1.2px at 38% 8%,#fff7,transparent),radial-gradient(1.6px 1.6px at 60% 22%,#ffe28a99,transparent),radial-gradient(1.2px 1.2px at 82% 12%,#fff8,transparent),radial-gradient(1.4px 1.4px at 92% 38%,#fff7,transparent),radial-gradient(1.2px 1.2px at 5% 60%,#fff6,transparent);pointer-events:none}
.hx-txt{position:relative;z-index:2;padding-bottom:40px}
.hx h1{font-size:clamp(34px,5.2vw,64px);font-weight:900;margin:0 0 16px;letter-spacing:-1px;text-shadow:0 4px 24px rgba(0,0,0,.5)}
.hx h1 span{color:var(--gold);background:linear-gradient(180deg,#ffe28a,#f5b800);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.hx p{font-size:clamp(15px,1.7vw,19px);color:#e6eeff;margin:0 0 24px;max-width:520px}
.hx-cta{display:flex;gap:14px;flex-wrap:wrap}.hx-cta .tt-btn{min-height:52px;border-radius:999px;padding:0 26px;font-size:16px}
.hx-art{position:relative;z-index:1;height:100%;min-height:400px;display:flex;justify-content:center;align-items:flex-end}
.hx-medal{position:relative;width:min(360px,80%);aspect-ratio:1/1.05;margin-bottom:46px;display:flex;flex-direction:column;align-items:center}
.hx-crown{position:absolute;top:-6%;left:50%;width:56%;height:auto;transform:translateX(-50%);mix-blend-mode:screen;filter:drop-shadow(0 0 22px rgba(245,197,66,.85));z-index:3}
.hx-ring{position:absolute;top:19%;left:50%;width:62%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;padding:7px;background:conic-gradient(from 30deg,#fff1b0,#f5c542,#a86a00,#ffe28a,#f5c542,#fff1b0);box-shadow:0 0 50px rgba(245,197,66,.65),inset 0 0 18px rgba(0,0,0,.4);z-index:2}
.hx-ring>*{width:100%;height:100%;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#1d4fd0,#07123a);font-weight:900;font-size:60px;color:var(--gold2)}
.hx-laurel{position:absolute;top:17%;left:50%;width:78%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;border:5px solid transparent;border-top-color:transparent;background:conic-gradient(from 200deg,transparent 0 12%,rgba(245,197,66,.85) 12% 44%,transparent 44% 56%,rgba(245,197,66,.85) 56% 88%,transparent 88%) border-box;-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 9px),#000 calc(100% - 8px));mask:radial-gradient(farthest-side,transparent calc(100% - 9px),#000 calc(100% - 8px));opacity:.9;z-index:1}
.hx-ribbon{position:absolute;bottom:2%;left:50%;transform:translateX(-50%) rotate(-3deg);z-index:4;padding:9px 26px;white-space:nowrap;font-weight:900;font-size:clamp(14px,1.9vw,22px);letter-spacing:.01em;color:#2a1700;background:linear-gradient(180deg,#ffe9a0,#f5c542 55%,#d99a10);clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%);box-shadow:0 8px 24px rgba(0,0,0,.5)}
.hx-name{position:absolute;bottom:-34px;left:50%;transform:translateX(-50%);z-index:4;white-space:nowrap;font-weight:700;color:#ffe9a0;display:flex;gap:6px;align-items:center;font-size:14px}
.hx-pod{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:118%;height:46px;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,#2a5cc8,#0a1a55 70%);box-shadow:0 -4px 0 #f5c542,0 0 40px rgba(61,160,255,.6)}
.hx-tile{position:absolute;z-index:3;width:clamp(58px,9vw,96px);aspect-ratio:1;border-radius:22%;display:flex;align-items:center;justify-content:center;transform:rotate(var(--r));box-shadow:0 14px 36px rgba(0,0,0,.55),0 0 28px var(--g)}
.hx-tile.tk{left:0;top:16%;--r:-8deg;--g:rgba(60,220,255,.45);background:linear-gradient(145deg,#15161f,#000);border:1px solid rgba(255,255,255,.2)}
.hx-tile.yt{right:0;top:12%;--r:9deg;--g:rgba(255,40,60,.5);background:linear-gradient(145deg,#ff4a5a,#c40018)}
.hx-tile.tk svg{width:56%;height:56%;filter:drop-shadow(2px 2px 0 #ff2d55) drop-shadow(-2px -2px 0 #25f4ee)}.hx-tile.yt svg{width:46%;height:46%}
/* BANNIÈRE CHALLENGE */
.cb{margin:20px 0 0;display:grid;grid-template-columns:auto 1.2fr 1fr 1.1fr auto;align-items:center;gap:22px;padding:18px 26px;border-radius:24px;border:2px solid #2ea8ff;background:linear-gradient(90deg,rgba(10,35,90,.85),rgba(6,18,52,.9));box-shadow:0 0 0 1px rgba(46,168,255,.4),0 0 34px rgba(46,168,255,.45),inset 0 0 30px rgba(29,107,255,.18)}
.cb-tr{width:92px;height:92px;display:flex;align-items:center;justify-content:center;color:var(--gold);filter:drop-shadow(0 0 16px rgba(245,197,66,.75))}.cb-tr svg{width:84px;height:84px}
.cb-t{font-size:clamp(20px,2.4vw,30px);font-weight:900;line-height:1.1;color:#8fd3ff;text-transform:uppercase;letter-spacing:.01em;text-shadow:0 0 18px rgba(46,168,255,.55)}
.cb-t small{display:block;font-size:13px;font-weight:600;color:#cfe3ff;text-transform:none;margin-top:6px;letter-spacing:0;text-shadow:none}
.cb-c{display:flex;align-items:center;gap:14px;padding-left:22px;border-left:1.5px solid rgba(46,168,255,.4);color:#8fd3ff}
.cb-c b{display:block;font-size:clamp(20px,2.2vw,28px);color:#fff;line-height:1.1}.cb-c span{font-size:12px;color:var(--mut)}
.cb-r{display:flex;align-items:center;gap:14px;padding-left:22px;border-left:1.5px solid rgba(46,168,255,.4);color:var(--gold)}
.cb-r small{display:block;color:#e6eeff;font-size:15px;font-weight:600}.cb-r b{display:block;font-size:clamp(22px,2.6vw,34px);font-weight:900;color:var(--gold2);line-height:1.1;text-shadow:0 0 18px rgba(245,197,66,.5)}.cb-r span{font-size:12px;color:var(--mut)}
.cb .tt-btn.red{min-height:56px;border-radius:999px;padding:0 28px;font-size:17px}
/* GRILLE ACCUEIL : vidéos + classement */
.hm2{display:grid;grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);gap:22px;margin-top:8px}.hm2>*{min-width:0}
.sh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:26px 0 14px}.sh h2{margin:0;display:flex;align-items:center;gap:10px}
.sh-ic{width:34px;height:34px;border-radius:50%;background:var(--red);display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 16px rgba(255,31,61,.6)}
.sh a.more{color:var(--cy);font-size:13px;font-weight:600}
.pop{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.pop .tt-th{aspect-ratio:4/5!important}
.rk-panel{box-sizing:border-box;max-width:100%;margin-top:26px;border-radius:22px;padding:18px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(14,30,78,.7),rgba(5,12,34,.9));box-shadow:var(--glow);align-self:start}
.rk-panel h2{margin:0 0 14px;font-size:20px}
.rk-tabs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-bottom:12px}
.rk-tab{min-height:40px;padding:0 24px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:#e6eeff;font:inherit;font-weight:700;cursor:pointer}
.rk-tab[aria-selected=true]{background:linear-gradient(180deg,#3da0ff,#1259e8);border-color:transparent;box-shadow:0 0 18px rgba(46,168,255,.55);color:#fff}
.rk-row{display:flex;align-items:center;gap:11px;padding:9px 2px;border-bottom:1px solid rgba(255,255,255,.07)}.rk-row:last-child{border-bottom:0}
.rk-row .nm{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rk-row .sc{font-weight:600;white-space:nowrap;color:#e6eeff}
.rk-row .cr{display:inline-flex;width:24px;color:var(--gold);filter:drop-shadow(0 0 6px rgba(245,197,66,.7))}
.rk-n{flex:none;width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;background:rgba(61,160,255,.25);color:#cfe3ff}
.rk-n.top{background:linear-gradient(135deg,#ffe28a,#e0a81c);color:#2a1d00}.rk-n.n2{background:linear-gradient(135deg,#e6edf8,#98a7c4);color:#101828}.rk-n.n3{background:linear-gradient(135deg,#ffb26b,#c8611c);color:#2a1100}
.rk-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px}.rk-bar>i{display:block;height:100%;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
/* BARRE FONCTIONNALITÉS */
.fb{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-top:22px}
.fb a{display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(14,30,78,.6),rgba(5,12,34,.85));transition:border-color .2s,box-shadow .2s,transform .2s;min-height:78px}
.fb a:hover{border-color:var(--cy);box-shadow:var(--glow);transform:translateY(-2px)}
.fb .fi{flex:none;width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06)}
.fb b{display:block;font-size:16px}.fb small{color:var(--mut);font-size:13px}
.fb .tk{color:#fff}.fb .tk svg{filter:drop-shadow(1.5px 1.5px 0 #ff2d55) drop-shadow(-1.5px -1.5px 0 #25f4ee)}.fb .yt{background:#ff0000;color:#fff}.fb .gd{color:var(--gold)}
/* COURONNES existantes */
.crown-card{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:18px;border:1px solid var(--gold);background:linear-gradient(135deg,rgba(245,197,66,.18),rgba(29,107,255,.12) 70%);box-shadow:0 0 24px rgba(245,197,66,.22);position:relative;overflow:hidden}
.crown-wrap{position:relative;padding-top:34px;flex:none}
.crown-ico{position:absolute;top:-4px;left:50%;width:54px;height:auto;mix-blend-mode:screen;transform:translateX(-50%);filter:drop-shadow(0 0 8px rgba(245,197,66,.85))}
.crown-ring{display:inline-block;border-radius:50%;box-shadow:0 0 0 3px var(--gold),0 0 18px rgba(245,197,66,.65)}
.crown-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.08em;padding:3px 9px;border-radius:999px;color:#2a1d00;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
.sp-band{margin:14px 0;text-align:center}.sp-lbl{display:block;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin-bottom:8px}
.sp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}.sp-row a{display:inline-flex;align-items:center;justify-content:center;background:#fff;border-radius:10px;padding:8px 14px;min-height:44px}
.sp-row img{display:block;height:30px;width:auto;max-width:130px;object-fit:contain;filter:grayscale(1);opacity:.8}.sp-row a:hover img{filter:none;opacity:1}
.hm-anchor{scroll-margin-top:84px}
@media(max-width:1100px){.cb{grid-template-columns:auto 1fr 1fr;row-gap:16px}.cb .tt-btn{grid-column:1/-1}.hm2{grid-template-columns:minmax(0,1fr)}.fb{grid-template-columns:repeat(3,1fr)}.pop .tt-th{aspect-ratio:1/1!important}}
@media(max-width:900px){
 .hx{grid-template-columns:1fr;padding:22px 16px 0;min-height:0;border-radius:22px}
 .hx-txt{padding-bottom:6px;text-align:left}.hx h1{font-size:clamp(30px,9vw,44px)}.hx p{margin-bottom:16px}
 .hx-cta .tt-btn{min-height:48px;font-size:15px;padding:0 20px;flex:1}
 .hx-art{min-height:300px}.hx-medal{width:min(290px,78%);margin-bottom:38px}
 .cb{grid-template-columns:auto 1fr;padding:16px;gap:12px;border-radius:20px}.cb-tr{width:64px;height:64px}.cb-tr svg{width:58px;height:58px}
 .cb-c,.cb-r{grid-column:1/-1;border-left:0;padding-left:0;border-top:1px solid rgba(46,168,255,.3);padding-top:12px}
 .pop{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;margin:0 -14px;padding:0 14px 8px;-webkit-overflow-scrolling:touch}
 .pop>*{flex:0 0 78%;scroll-snap-align:start}.pop .tt-th{aspect-ratio:4/5!important}
 .fb{grid-template-columns:1fr 1fr}.fb a:last-child{grid-column:1/-1}
}
@media(max-width:380px){.hx-art{min-height:260px}.fb a{padding:12px;gap:10px}.cb-t{font-size:18px}.pop>*{flex-basis:86%}}
@media(prefers-reduced-motion:no-preference){
 .hx-crown{animation:hxf 3.2s ease-in-out infinite}.hx-tile.tk{animation:hxt 5s ease-in-out infinite}.hx-tile.yt{animation:hxt 5.6s ease-in-out infinite reverse}
 @keyframes hxf{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-6px)}}
 @keyframes hxt{0%,100%{transform:rotate(var(--r)) translateY(0)}50%{transform:rotate(var(--r)) translateY(-7px)}}
}
`;

function CrownCard({ r, names }: { r: Crown; names: Record<string, string> }) {
  const king = r.crown === "king";
  return (
    <Link className="crown-card" href={`/creator?h=${encodeURIComponent(r.handle)}`}>
      <div className="crown-wrap">
        <img className="crown-ico" src={CROWN_SRC} alt="Couronne" />
        <span className="crown-ring"><Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={62} /></span>
      </div>
      <div style={{ minWidth: 0, position: "relative" }}>
        <span className="crown-tag">{king ? "ROI" : "REINE"} DE LA SEMAINE</span>
        <div style={{ fontSize: 18, fontWeight: 800, margin: "6px 0 2px" }}>{r.public_name}</div>
        <small style={{ color: "var(--mut)" }}>{r.country_code ? (names[r.country_code] ?? r.country_code) : "Monde"} · {fmt(r.score)} pts</small><br />
        <small style={{ color: "var(--mut)" }}>{fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small>
      </div>
    </Link>
  );
}

function Hero({ king }: { king: Crown | null }) {
  const label = king ? (king.crown === "king" ? "ROI" : "REINE") + " DE LA SEMAINE" : "LE TRÔNE EST LIBRE";
  const inner = (
    <div className="hx-medal">
      <img className="hx-crown" src={CROWN_SRC} alt="" />
      <span className="hx-laurel" aria-hidden="true" />
      <div className="hx-ring">
        {king?.avatar_url
          ? <img src={king.avatar_url} alt={king.public_name} />
          : <div aria-hidden="true">{king ? king.public_name.slice(0, 1).toUpperCase() : "?"}</div>}
      </div>
      <div className="hx-ribbon">{label}</div>
      {king && <div className="hx-name">{king.public_name}</div>}
    </div>
  );
  return (
    <section className="hx" aria-label="Présentation">
      <div className="hx-txt">
        <h1>La scène mondiale<br />des <span>créateurs</span></h1>
        <p>Découvre les vidéos qui font le buzz.<br />Participe aux challenges. Remporte la couronne.</p>
        <div className="hx-cta">
          <Link className="tt-btn red" href="/#videos"><IcPlay s={22} />Explorer les vidéos</Link>
          <Link className="tt-btn gold" href="/challenge"><IcTrophy s={22} />Voir les challenges</Link>
        </div>
      </div>
      <div className="hx-art">
        <span className="hx-tile tk" aria-label="TikTok"><IcTikTok s={40} /></span>
        <span className="hx-tile yt" aria-label="YouTube"><IcPlay s={40} /></span>
        {king ? <Link href={`/creator?h=${encodeURIComponent(king.handle)}`} style={{ display: "contents" }}>{inner}</Link> : inner}
        <span className="hx-pod" aria-hidden="true" />
      </div>
    </section>
  );
}

function ChallengeBanner({ c, pool }: { c: any; pool: any }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!c) return (
    <section className="cb" aria-label="Challenge de la semaine">
      <span className="cb-tr"><IcTrophy s={84} /></span>
      <div className="cb-t" style={{ gridColumn: "span 3" }}>Le challenge de la semaine<small>Aucun challenge n’est en cours pour le moment. Revenez bientôt !</small></div>
      <Link className="tt-btn red" href="/challenge">Voir les challenges</Link>
    </section>
  );
  const s = Math.max(0, Math.floor((new Date(c.ends_at).getTime() - now) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  const total = Number(pool?.pool_total ?? 0); const n = Number(pool?.participants ?? 0);
  return (
    <section className="cb" aria-label="Challenge de la semaine">
      <span className="cb-tr"><IcTrophy s={84} /></span>
      <div className="cb-t">Le challenge<br />de la semaine<small>{c.title}</small></div>
      <div className="cb-c"><IcClock /><div><b>{p(d)} jours<br />{p(h)} h {p(m)} min {p(sec)} s</b></div></div>
      <div className="cb-r"><IcGift />
        <div><small>Récompense</small>
          <b>{c.prize_text ? c.prize_text : `${total.toLocaleString("fr-FR")} FCFA`}</b>
          <span>{c.prize_text ? `Cagnotte : ${total.toLocaleString("fr-FR")} FCFA · ` : "Cagnotte · "}{n} participant(s){c.entry_fee > 0 ? ` · Participation ${Number(c.entry_fee).toLocaleString("fr-FR")} FCFA` : " · Participation gratuite"}</span></div></div>
      <Link className="tt-btn red" href={`/challenge?id=${c.id}`}>Relever le défi →</Link>
    </section>
  );
}

function HomeInner() {
  const sp = useSearchParams(); const q = (sp.get("q") ?? "").trim().toLowerCase(); const pf = sp.get("p");
  const [tab, setTab] = useState<"world" | "mali">("mali");
  const [rows, setRows] = useState<Record<string, Video[]>>({});
  const [popular, setPopular] = useState<Creator[]>([]); const [fresh, setFresh] = useState<Creator[]>([]);
  const [african, setAfrican] = useState<Creator[]>([]);
  const [crownsWorld, setCrownsWorld] = useState<Crown[]>([]); const [crownsCountry, setCrownsCountry] = useState<Crown[]>([]); const cSel = tab === "mali" ? "ML" : ""; const [pools, setPools] = useState<any[]>([]); const [rank, setRank] = useState<any[]>([]); const [sponsors, setSponsors] = useState<any[]>([]); const [chal, setChal] = useState<any>(null); const [chalRank, setChalRank] = useState<any[]>([]); const [chalPool, setChalPool] = useState<any>(null);
  const [names, setNames] = useState<Record<string, string>>({}); const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const [n, secs, p, f] = await Promise.all([
        getCountryNames(), Promise.all(ROWS.map(([k]) => section(k, null, 8))), mostFollowed(6), newCreators(6),
      ]);
      setNames(n); setRows(Object.fromEntries(ROWS.map(([k], i) => [k, secs[i]]))); setPopular(p); setFresh(f); setLoaded(true);
    })();
  }, []);
  useEffect(() => {
    (async () => {
      const { data: cs } = await supabase.from("countries").select("code").eq("region", "africa");
      const codes = (cs ?? []).map((c: any) => c.code);
      if (!codes.length) return;
      const { data } = await supabase.from("creator_profiles")
        .select("id,handle,public_name,avatar_url,country_code,platform,listing_status,original_url,official_subscriber_count,bio")
        .eq("status", "active").in("country_code", codes).order("created_at", { ascending: false }).limit(12);
      setAfrican((data ?? []) as Creator[]);
    })();
  }, []);
  useEffect(() => {
    (async () => {
      const [w, c] = await Promise.all([
        supabase.rpc("tubetop_weekly_crowns", { p_by_country: false, p_country: null }),
        supabase.rpc("tubetop_weekly_crowns", { p_by_country: true, p_country: null }),
      ]);
      supabase.rpc("tubetop_crown_pools").then(({ data }) => setPools(data ?? []));
      setCrownsWorld((w.data ?? []) as Crown[]); setCrownsCountry((c.data ?? []) as Crown[]);
    })();
  }, []);
  useEffect(() => { supabase.rpc("tubetop_weekly_ranking", { p_country: cSel || null }).then(({ data }) => setRank(data ?? [])); }, [cSel]);
  useEffect(() => { supabase.from("crown_sponsors").select("id,name,logo_url,link_url,country_code").order("sort_order").order("created_at").then(({ data }) => setSponsors(data ?? [])); }, []);
  const shownSponsors = sponsors.filter((p) => !p.country_code || p.country_code === cSel);
  useEffect(() => { (async () => {
    const nowIso = new Date().toISOString();
    const { data } = await supabase.from("challenges").select("*").eq("status", "active").lte("starts_at", nowIso).gt("ends_at", nowIso).order("starts_at", { ascending: false }).limit(1);
    const c = data?.[0] ?? null; setChal(c);
    supabase.rpc("tubetop_finalize_due_challenges").then(() => {});
    if (c) {
      const { data: r } = await supabase.rpc("tubetop_challenge_ranking", { p_challenge: c.id }); setChalRank((r ?? []) as any[]);
      const { data: p } = await supabase.rpc("tubetop_challenge_pool", { p_challenge: c.id }); setChalPool(Array.isArray(p) ? p[0] ?? null : p);
    }
  })(); }, []);
  const countryOpts = [...new Set(["ML", ...crownsCountry.map((r) => r.country_code!)])].sort((x, y) => (names[x] ?? x).localeCompare(names[y] ?? y));
  const shown = cSel ? crownsCountry.filter((r) => r.country_code === cSel) : crownsWorld;
  const empty = loaded && Object.values(rows).every((r) => !r.length);

  const pool_ = [...ROWS.map(([k]) => rows[k] ?? [])].flat();
  const seen = new Set<string>(); const all = pool_.filter((v) => !seen.has(v.id) && (seen.add(v.id), true));
  const filtered = all.filter((v) => (!pf || v.platform === pf) && (!q || `${v.title} ${v.creator?.public_name ?? ""} ${v.creator?.handle ?? ""}`.toLowerCase().includes(q)));
  const popularVideos = filtered.slice(0, 6);
  const merged = [...rank].sort((x, y) => Number(y.score) - Number(x.score)).slice(0, 5);
  const maxScore = Math.max(1, ...merged.map((r) => Number(r.score)));
  const heroCrown: Crown | null = [...crownsWorld, ...crownsCountry].sort((x, y) => Number(y.score) - Number(x.score))[0] ?? null;

  return (
    <Shell>
      <style>{HOME_CSS}</style>
      <Hero king={heroCrown} />
      <ChallengeBanner c={chal} pool={chalPool} />

      <div className="hm2">
        <section id="videos" className="hm-anchor" aria-label="Vidéos populaires">
          <div className="sh"><h2><span className="sh-ic"><IcPlay s={16} /></span>Vidéos populaires{pf ? ` · ${pf === "tiktok" ? "TikTok" : "YouTube"}` : ""}{q ? ` · « ${sp.get("q")} »` : ""}</h2>
            {(pf || q) ? <Link className="more" href="/#videos">Tout afficher</Link> : <a className="more" href="#toutes">Voir toutes les vidéos →</a>}</div>
          {!loaded && <p className="tt-msg">Chargement du catalogue…</p>}
          {loaded && popularVideos.length === 0 && <p className="tt-msg">{(pf || q) ? "Aucun résultat pour cette recherche." : "Le catalogue est en cours de constitution. Revenez très vite !"}</p>}
          <div className="pop">{popularVideos.map((v) => <VideoCard key={v.id} v={v} names={names} />)}</div>
        </section>

        <section className="rk-panel hm-anchor" id="classement" aria-label="Classement de la semaine">
          <h2>Classement de la semaine</h2>
          <div className="rk-tabs" role="tablist">
            <button role="tab" className="rk-tab" aria-selected={tab === "world"} onClick={() => setTab("world")}>Monde</button>
            <button role="tab" className="rk-tab" aria-selected={tab === "mali"} onClick={() => setTab("mali")}>Mali</button>
          </div>
          {merged.length === 0 && <p className="tt-msg" style={{ margin: 0 }}>Aucun participant validé pour le moment.</p>}
          {merged.map((r, i) => <Link key={r.creator_id} className="rk-row" href={`/creator?h=${encodeURIComponent(r.handle)}`}>
            <span className={"rk-n" + (i === 0 ? " top" : i === 1 ? " n2" : i === 2 ? " n3" : "")}>{i + 1}</span>
            <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={34} />
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span className="nm">{r.public_name}</span><span className="sc">{fmt(r.score)} pts</span></div>
              <div className="rk-bar"><i style={{ width: `${Math.max(4, (Number(r.score) / maxScore) * 100)}%` }} /></div></div>
            <span className="cr">{i < 3 && <IcCrown s={22} />}</span>
          </Link>)}
          <small style={{ color: "var(--mut)", display: "block", marginTop: 10 }}>Classement automatique (lundi à dimanche) : vues, j’aime et partages faits sur TUBETOP.</small>
        </section>
      </div>

      <nav className="fb" aria-label="Fonctionnalités">
        <Link href="/?p=tiktok#videos"><span className="fi tk"><IcTikTok s={28} /></span><span><b>TikTok</b><small>Publications TikTok</small></span></Link>
        <Link href="/?p=youtube#videos"><span className="fi yt"><IcPlay s={24} /></span><span><b>YouTube</b><small>Vidéos YouTube</small></span></Link>
        <Link href="/challenge"><span className="fi gd"><IcTrophy s={30} /></span><span><b>Challenges</b><small>Gagne des prix</small></span></Link>
        <Link href="/#couronnes"><span className="fi gd"><IcCrown s={30} /></span><span><b>Couronnes</b><small>Deviens le meilleur</small></span></Link>
        <Link href="/dashboard/contenus"><span className="fi gd"><IcChart /></span><span><b>Suivi</b><small>Tes performances</small></span></Link>
      </nav>

      <span id="toutes" className="hm-anchor" />
      {empty && <p className="tt-msg">Le catalogue est en cours de constitution. Revenez très vite !</p>}
      {ROWS.map(([k, title]) => rows[k]?.length ? <div key={k}><h2>{title}</h2><div className="tt-grid">{rows[k].map((v) => <VideoCard key={v.id} v={v} names={names} />)}</div></div> : null)}

      <section id="couronnes" className="hm-anchor">
        <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="tt-gold" style={{ display: "inline-flex" }}><IcCrown s={30} /></span>{tab === "mali" ? "Roi et Reine du Mali de la semaine" : "Rois et Reines du monde de la semaine"}</h2>
        {cSel && pools.filter((p) => p.country_code === cSel).map((p) => <p key={p.country_code} style={{ margin: "0 0 8px" }}>Cagnotte des gagnants : <b>{Number(p.prize_pool).toLocaleString("fr-FR")} {p.currency === "XOF" ? "FCFA" : "USDT"}</b> · {p.participants} participant(s)</p>)}
        <div className="tt-cr">{shown.map((r) => <CrownCard key={r.crown + r.creator_id} r={r} names={names} />)}</div>
        {shownSponsors.length > 0 && <div className="sp-band">
          <span className="sp-lbl">Présenté par</span>
          <div className="sp-row">{shownSponsors.map((p) => <a key={p.id} href={p.link_url} target="_blank" rel="sponsored noopener noreferrer" aria-label={`${p.name} (sponsor)`}><img src={p.logo_url} alt={p.name} loading="lazy" /></a>)}</div>
        </div>}
        {shown.length === 0 && <div className="tt-box"><p style={{ margin: 0 }}>Le trône est libre cette semaine ! Aucun Roi ni Reine pour le moment. Participez depuis l’Espace créateur : le créateur le plus actif remporte la couronne.</p>
          <p style={{ margin: "10px 0 0" }}><Link className="tt-btn red" href="/dashboard/contenus">Participer</Link></p></div>}
        {(["king", "queen"] as const).map((k) => { const list = rank.filter((r) => r.crown === k); const max = Math.max(1, ...list.map((r) => Number(r.score))); return (
          <div className="tt-box" key={k}>
            <b>Classement {k === "king" ? "des Rois" : "des Reines"}</b>
            {list.length === 0 && <p className="tt-msg" style={{ margin: "8px 0 0" }}>Aucun participant validé pour le moment.</p>}
            {list.map((r) => <Link key={r.creator_id} className="rk-row" href={`/creator?h=${encodeURIComponent(r.handle)}`}>
              <span className={"rk-n" + (r.rank <= 3 ? " top" : "")}>{r.rank}</span>
              <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.public_name}</b><b style={{ color: "var(--gold)" }}>{fmt(r.score)} pts</b></div>
                <small style={{ color: "var(--mut)" }}>{names[r.country_code] ?? r.country_code ?? ""} · {fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small>
                <div className="rk-bar"><i style={{ width: `${Math.max(4, (Number(r.score) / max) * 100)}%` }} /></div>
              </div>
            </Link>)}
          </div>); })}
      </section>

      <section id="createurs" className="hm-anchor">
        {african.length > 0 && <><h2>Créateurs africains</h2><div className="tt-cr">{african.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
        {popular.length > 0 && <><h2>Créateurs les plus suivis</h2><div className="tt-cr">{popular.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
        {fresh.length > 0 && <><h2>Nouveaux créateurs</h2><div className="tt-cr">{fresh.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      </section>
      <p style={{ marginTop: 30 }}><Link className="tt-btn red" href="/dashboard/contenus">Vous êtes créateur ? Revendiquez votre profil</Link></p>
    </Shell>
  );
}

export default function Home() { return <Suspense fallback={null}><HomeInner /></Suspense>; }
