"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { section, mostFollowed, newCreators, getCountryNames, type Video, type Creator } from "@/lib/catalog";
import { supabase } from "@/lib/supabase";
import { CROWN_SRC } from "@/lib/crownImg";
import { Shell, VideoCard, CreatorCard, Avatar, fmt } from "@/components/ui";

const ROWS: [string, string, string][] = [
  ["global_trending", "Global Trending", "Tendances mondiales"],
  ["youtube_popular", "YouTube Popular", "Les vidéos YouTube populaires"],
  ["tiktok_discover", "TikTok Discover", "Les publications TikTok à découvrir"],
  ["african_creators", "African Creators", "Contenus africains"],
  ["editors_choice", "Editor’s Choice", "Le choix de l’équipe"],
  ["recently_added", "Recently Added", "Ajoutés récemment"],
];


type Crown = { crown: "king" | "queen"; creator_id: string; handle: string; public_name: string; avatar_url: string | null; country_code: string | null; views: number; likes: number; shares: number; score: number };
const CROWN_CSS = `
.crown-card{display:flex;gap:14px;align-items:center;margin:0 0 12px;padding:14px 16px;border-radius:18px;border:1px solid #f5c542;background:linear-gradient(135deg,rgba(245,197,66,.18),rgba(255,45,85,.10) 70%);box-shadow:0 0 24px rgba(245,197,66,.22);text-decoration:none;color:inherit;position:relative;overflow:hidden}
.crown-card:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);transform:skewX(-20deg);animation:crownShine 4.5s ease-in-out infinite}
.crown-wrap{position:relative;padding-top:34px;flex:none}
.crown-ico{position:absolute;top:-4px;left:50%;width:54px;height:auto;mix-blend-mode:screen;transform:translateX(-50%);filter:drop-shadow(0 0 8px rgba(245,197,66,.85));animation:crownFloat 2.4s ease-in-out infinite}
.rk-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}
.ch-hero{border:1px solid rgba(32,217,243,.35)!important;box-shadow:0 0 40px rgba(32,217,243,.08)}
.ch-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.1em;padding:3px 10px;border-radius:999px;color:#04222a;background:linear-gradient(90deg,#8cf1ff,#20d9f3)}
.ch-cd{display:flex;gap:8px;margin:10px 0}.ch-cd div{min-width:58px;text-align:center;padding:8px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
.ch-cd b{display:block;font-size:22px;line-height:1.1}.ch-cd span{font-size:10px;color:var(--mut);text-transform:uppercase;letter-spacing:.08em}
.sp-band{margin:4px 0 14px;text-align:center}
.sp-lbl{display:block;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin-bottom:8px}
.sp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.sp-row a{display:inline-flex;align-items:center;justify-content:center;background:#fff;border-radius:10px;padding:8px 14px;min-height:44px}
.sp-row img{display:block;height:30px;width:auto;max-width:130px;object-fit:contain;filter:grayscale(1);opacity:.8;transition:filter .2s,opacity .2s}
.sp-row a:hover img,.sp-row a:focus img,.sp-row a:active img{filter:none;opacity:1}
.rk-n{flex:none;width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:rgba(255,255,255,.08);color:var(--mut)}
.rk-n.top{background:linear-gradient(135deg,#ffe28a,#e0a81c);color:#2a1d00}
.rk-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px}
.rk-bar>i{display:block;height:100%;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
.crown-ring{display:inline-block;border-radius:50%;box-shadow:0 0 0 3px #f5c542,0 0 18px rgba(245,197,66,.65)}
.crown-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.08em;padding:3px 9px;border-radius:999px;color:#2a1d00;background:linear-gradient(90deg,#ffe28a,#f5c542 60%,#e0a81c)}
@keyframes crownFloat{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-4px)}}
@keyframes crownShine{0%,60%{left:-60%}100%{left:130%}}
@media (prefers-reduced-motion:reduce){.crown-ico,.crown-card:after{animation:none}}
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


function ChallengeBlock({ c, rank, pool }: { c: any; rank: any[]; pool: any }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((new Date(c.ends_at).getTime() - now) / 1000));
  const parts: [string, number][] = [["j", Math.floor(s / 86400)], ["h", Math.floor((s % 86400) / 3600)], ["min", Math.floor((s % 3600) / 60)], ["s", s % 60]];
  return (
    <div className="tt-box ch-hero">
      <span className="ch-tag">CHALLENGE DE LA SEMAINE</span>
      <h2 style={{ margin: "10px 0 6px" }}>{c.title}</h2>
      {c.description && <p style={{ color: "#dfe3ee", margin: "0 0 6px" }}>{String(c.description).slice(0, 200)}{String(c.description).length > 200 ? "…" : ""}</p>}
      <p style={{ margin: "4px 0" }}>Participation : <b>{c.entry_fee > 0 ? `${Number(c.entry_fee).toLocaleString("fr-FR")} FCFA` : "Gratuite"}</b>{c.prize_text ? <> · Récompense : <b>{c.prize_text}</b></> : null}</p>
      <p style={{ margin: "8px 0", fontSize: 22, fontWeight: 800, color: "#f5c542" }}>Cagnotte : {Number(pool?.pool_total ?? 0).toLocaleString("fr-FR")} FCFA <small style={{ fontSize: 12, fontWeight: 400, color: "var(--mut)" }}>({Number(pool?.participants ?? 0)} participant(s))</small></p>
      {s > 0 && <div className="ch-cd">{parts.map(([l, n]) => <div key={l}><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}</div>}
      {rank.slice(0, 3).map((r) => <div className="rk-row" key={r.video_id}><span className={"rk-n" + (r.rank <= 3 ? " top" : "")}>{r.rank}</span><Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={30} /><b style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.public_name}</b><b style={{ color: "#f5c542" }}>{fmt(r.score)} pts</b></div>)}
      <p style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 0" }}>
        <Link className="tt-btn red" href={`/challenge?id=${c.id}`}>Participer</Link>
        <Link className="tt-btn" href={`/challenge?id=${c.id}`}>Voir le classement</Link>
      </p>
    </div>
  );
}

export default function Home() {
  const [rows, setRows] = useState<Record<string, Video[]>>({});
  const [popular, setPopular] = useState<Creator[]>([]); const [fresh, setFresh] = useState<Creator[]>([]);
  const [african, setAfrican] = useState<Creator[]>([]);
  const [crownsWorld, setCrownsWorld] = useState<Crown[]>([]); const [crownsCountry, setCrownsCountry] = useState<Crown[]>([]); const [cSel, setCSel] = useState("ML"); const [pools, setPools] = useState<any[]>([]); const [rank, setRank] = useState<any[]>([]); const [sponsors, setSponsors] = useState<any[]>([]); const [chal, setChal] = useState<any>(null); const [chalRank, setChalRank] = useState<any[]>([]); const [chalPool, setChalPool] = useState<any>(null);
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

  return (
    <Shell>
      <section className="tt-hero">
        <div className="tt-logo" style={{ fontSize: 40 }}>TUBE<b>TOP</b></div>
        <h1>Découvrez le meilleur de <span className="tt-r">YouTube</span> et <span className="tt-c">TikTok</span> au même endroit !</h1>
        <p>Tendances mondiales, créateurs à découvrir, contenus incroyables… Explorez, regardez, partagez !</p>
      </section>
      {!loaded && <p className="tt-msg">Chargement du catalogue…</p>}
      {empty && <p className="tt-msg">Le catalogue est en cours de constitution. Revenez très vite !</p>}
      {ROWS.map(([k, title]) => rows[k]?.length ? <div key={k}><h2>{title}</h2><div className="tt-grid">{rows[k].map((v) => <VideoCard key={v.id} v={v} names={names} />)}</div></div> : null)}
      {chal && <ChallengeBlock c={chal} rank={chalRank} pool={chalPool} />}
      {<>
        <style>{CROWN_CSS}</style>
        <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><img src={CROWN_SRC} alt="" style={{ width: 36, height: "auto", mixBlendMode: "screen" }} />Roi et Reine du Mali de la semaine</h2>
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
            {list.map((r) => <Link key={r.creator_id} className="rk-row" href={`/creator?h=${encodeURIComponent(r.handle)}`} style={{ textDecoration: "none", color: "inherit" }}>
              <span className={"rk-n" + (r.rank <= 3 ? " top" : "")}>{r.rank}</span>
              <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.public_name}</b><b style={{ color: "#f5c542" }}>{fmt(r.score)} pts</b></div>
                <small style={{ color: "var(--mut)" }}>{names[r.country_code] ?? r.country_code ?? ""} · {fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small>
                <div className="rk-bar"><i style={{ width: `${Math.max(4, (Number(r.score) / max) * 100)}%` }} /></div>
              </div>
            </Link>)}
          </div>); })}
        <small style={{ color: "var(--mut)" }}>Classement automatique de la semaine (lundi à dimanche) parmi les participants : vues, j’aime et partages faits sur TUBETOP.</small>
      </>}
      {african.length > 0 && <><h2>Créateurs africains</h2><div className="tt-cr">{african.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {popular.length > 0 && <><h2>Most Followed Creators</h2><div className="tt-cr">{popular.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {fresh.length > 0 && <><h2>New Creators</h2><div className="tt-cr">{fresh.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      <p style={{ marginTop: 30 }}><Link className="tt-btn red" href="/dashboard/contenus">Vous êtes créateur ? Revendiquez votre profil</Link></p>
    </Shell>
  );
}
