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
function CrownCard({ r, names }: { r: Crown; names: Record<string, string> }) {
  const king = r.crown === "king";
  return (
    <Link className="tt-box" href={`/creator?h=${encodeURIComponent(r.handle)}`} style={{ display: "flex", gap: 14, alignItems: "center", border: "1px solid #f5c542" }}>
      <div style={{ position: "relative", paddingTop: 22 }}>
        <span style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", fontSize: 28, lineHeight: 1 }}>👑</span>
        <Avatar c={{ avatar_url: r.avatar_url, public_name: r.public_name } as any} size={60} />
      </div>
      <div style={{ minWidth: 0 }}>
        <small style={{ color: "#f5c542", fontWeight: 700 }}>{king ? "ROI" : "REINE"} DE LA SEMAINE{r.country_code ? ` · ${names[r.country_code] ?? r.country_code}` : " · MONDE"}</small>
        <div><b>{r.public_name}</b></div>
        <small style={{ color: "var(--mut)" }}>{fmt(r.views)} vues · {fmt(r.likes)} j’aime · {fmt(r.shares)} partages</small>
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
      {(crownsWorld.length > 0 || crownsCountry.length > 0) && <>
        <h2>👑 Roi et Reine de la semaine</h2>
        <select value={cSel} onChange={(e) => setCSel(e.target.value)} style={{ marginBottom: 10, padding: "8px 12px", borderRadius: 10, background: "var(--card)", color: "#fff", border: "1px solid var(--line)" }}>
          <option value="">🌐 Monde</option>{countryOpts.map((cc) => <option key={cc} value={cc}>{names[cc] ?? cc}</option>)}
        </select>
        {cSel && pools.filter((p) => p.country_code === cSel).map((p) => <p key={p.country_code} style={{ margin: "0 0 8px" }}>💰 Cagnotte des gagnants : <b>{Number(p.prize_pool).toLocaleString("fr-FR")} {p.currency === "XOF" ? "FCFA" : "USDT"}</b> · {p.participants} participant(s)</p>)}
        <div className="tt-cr">{shown.map((r) => <CrownCard key={r.crown + r.creator_id} r={r} names={names} />)}</div>
        <small style={{ color: "var(--mut)" }}>Classement automatique de la semaine (lundi à dimanche) parmi les participants : vues, j’aime et partages faits sur TUBETOP.</small>
      </>}
      {african.length > 0 && <><h2>🌍 Créateurs africains</h2><div className="tt-cr">{african.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {popular.length > 0 && <><h2>🏆 Most Followed Creators</h2><div className="tt-cr">{popular.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {fresh.length > 0 && <><h2>🌱 New Creators</h2><div className="tt-cr">{fresh.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      <p style={{ marginTop: 30 }}><Link className="tt-btn red" href="/dashboard/contenus">Vous êtes créateur ? Revendiquez votre profil</Link></p>
    </Shell>
  );
}
