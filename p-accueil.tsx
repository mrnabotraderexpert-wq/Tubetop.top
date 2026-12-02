"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { section, mostFollowed, newCreators, getCountryNames, type Video, type Creator } from "@/lib/catalog";
import { supabase } from "@/lib/supabase";
import { Shell, VideoCard, CreatorCard, Avatar, fmt } from "@/components/ui";

const ROWS: [string, string, string][] = [
  ["global_trending", "🔥 Global Trending", "Tendances mondiales"],
  ["youtube_popular", "▶ YouTube Popular", "Les vidéos YouTube populaires"],
  ["tiktok_discover", "♪ TikTok Discover", "Les publications TikTok à découvrir"],
  ["african_creators", "🌍 African Creators", "Contenus africains"],
  ["editors_choice", "⭐ Editor’s Choice", "Le choix de l’équipe"],
  ["recently_added", "🆕 Recently Added", "Ajoutés récemment"],
];


type Crown = { crown: "king" | "queen"; creator_id: string; handle: string; public_name: string; avatar_url: string | null; country_code: string | null; views: number; likes: number; shares: number; score: number };
const CROWN_CSS = `
.crown-card{display:flex;gap:14px;align-items:center;margin:0 0 12px;padding:14px 16px;border-radius:18px;border:1px solid #f5c542;background:linear-gradient(135deg,rgba(245,197,66,.18),rgba(255,45,85,.10) 70%);box-shadow:0 0 24px rgba(245,197,66,.22);text-decoration:none;color:inherit;position:relative;overflow:hidden}
.crown-card:after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);transform:skewX(-20deg);animation:crownShine 4.5s ease-in-out infinite}
.crown-wrap{position:relative;padding-top:24px;flex:none}
.crown-ico{position:absolute;top:0;left:50%;font-size:30px;line-height:1;transform:translateX(-50%);filter:drop-shadow(0 0 8px rgba(245,197,66,.85));animation:crownFloat 2.4s ease-in-out infinite}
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
        <span className="crown-ico">👑</span>
        <span className="crown-ring"><Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={62} /></span>
      </div>
      <div style={{ minWidth: 0, position: "relative" }}>
        <span className="crown-tag">{king ? "ROI" : "REINE"} DE LA SEMAINE</span>
        <div style={{ fontSize: 18, fontWeight: 800, margin: "6px 0 2px" }}>{r.public_name}</div>
        <small style={{ color: "var(--mut)" }}>{r.country_code ? `📍 ${names[r.country_code] ?? r.country_code}` : "🌐 Monde"} · 🏆 {fmt(r.score)} pts</small><br />
        <small style={{ color: "var(--mut)" }}>▶ {fmt(r.views)} · ❤ {fmt(r.likes)} · ↗ {fmt(r.shares)}</small>
      </div>
    </Link>
  );
}

export default function Home() {
  const [rows, setRows] = useState<Record<string, Video[]>>({});
  const [popular, setPopular] = useState<Creator[]>([]); const [fresh, setFresh] = useState<Creator[]>([]);
  const [african, setAfrican] = useState<Creator[]>([]);
  const [crownsWorld, setCrownsWorld] = useState<Crown[]>([]); const [crownsCountry, setCrownsCountry] = useState<Crown[]>([]); const [cSel, setCSel] = useState(""); const [pools, setPools] = useState<any[]>([]);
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
  const countryOpts = [...new Set(crownsCountry.map((r) => r.country_code!))].sort((x, y) => (names[x] ?? x).localeCompare(names[y] ?? y));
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
      {<>
        <style>{CROWN_CSS}</style>
        <h2>👑 Roi et Reine de la semaine</h2>
        <select value={cSel} onChange={(e) => setCSel(e.target.value)} style={{ marginBottom: 10, padding: "8px 12px", borderRadius: 10, background: "var(--card)", color: "#fff", border: "1px solid var(--line)" }}>
          <option value="">🌐 Monde</option>{countryOpts.map((cc) => <option key={cc} value={cc}>{names[cc] ?? cc}</option>)}
        </select>
        {cSel && pools.filter((p) => p.country_code === cSel).map((p) => <p key={p.country_code} style={{ margin: "0 0 8px" }}>💰 Cagnotte des gagnants : <b>{Number(p.prize_pool).toLocaleString("fr-FR")} {p.currency === "XOF" ? "FCFA" : "USDT"}</b> · {p.participants} participant(s)</p>)}
        <div className="tt-cr">{shown.map((r) => <CrownCard key={r.crown + r.creator_id} r={r} names={names} />)}</div>
        {shown.length === 0 && <div className="tt-box"><p style={{ margin: 0 }}>👑 Le trône est libre cette semaine ! Aucun Roi ni Reine pour le moment{cSel ? " dans ce pays" : ""}. Participez depuis l’Espace créateur : le créateur le plus actif remporte la couronne.</p>
          <p style={{ margin: "10px 0 0" }}><Link className="tt-btn red" href="/dashboard/contenus">Participer</Link></p></div>}
        <small style={{ color: "var(--mut)" }}>Classement automatique de la semaine (lundi à dimanche) parmi les participants : vues, j’aime et partages faits sur TUBETOP.</small>
      </>}
      {african.length > 0 && <><h2>🌍 Créateurs africains</h2><div className="tt-cr">{african.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {popular.length > 0 && <><h2>🏆 Most Followed Creators</h2><div className="tt-cr">{popular.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {fresh.length > 0 && <><h2>🌱 New Creators</h2><div className="tt-cr">{fresh.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      <p style={{ marginTop: 30 }}><Link className="tt-btn red" href="/dashboard/contenus">Vous êtes créateur ? Revendiquez votre profil</Link></p>
    </Shell>
  );
}
