"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { section, mostFollowed, newCreators, getCountryNames, type Video, type Creator } from "@/lib/catalog";
import { supabase } from "@/lib/supabase";
import { Shell, VideoCard, CreatorCard } from "@/components/ui";

const ROWS: [string, string, string][] = [
  ["global_trending", "🔥 Global Trending", "Tendances mondiales"],
  ["youtube_popular", "▶ YouTube Popular", "Les vidéos YouTube populaires"],
  ["tiktok_discover", "♪ TikTok Discover", "Les publications TikTok à découvrir"],
  ["african_creators", "🌍 African Creators", "Contenus africains"],
  ["editors_choice", "⭐ Editor’s Choice", "Le choix de l’équipe"],
  ["recently_added", "🆕 Recently Added", "Ajoutés récemment"],
];

export default function Home() {
  const [rows, setRows] = useState<Record<string, Video[]>>({});
  const [popular, setPopular] = useState<Creator[]>([]); const [fresh, setFresh] = useState<Creator[]>([]);
  const [african, setAfrican] = useState<Creator[]>([]);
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
      {african.length > 0 && <><h2>🌍 Créateurs africains</h2><div className="tt-cr">{african.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {popular.length > 0 && <><h2>🏆 Most Followed Creators</h2><div className="tt-cr">{popular.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      {fresh.length > 0 && <><h2>🌱 New Creators</h2><div className="tt-cr">{fresh.map((c) => <CreatorCard key={c.id} c={c} names={names} />)}</div></>}
      <p style={{ marginTop: 30 }}><Link className="tt-btn red" href="/dashboard/contenus">Vous êtes créateur ? Revendiquez votre profil</Link></p>
    </Shell>
  );
}
