"use client";
import { useEffect, useState } from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getCreator, creatorVideos, getCountryNames, type Creator, type Video } from "@/lib/catalog";
import { Shell, Avatar, VideoCard, LISTING_LABEL, fmt } from "@/components/ui";
import PromoLinks from "@/components/PromoLinks";

function CreatorInner() {
  const handle = useSearchParams().get("h") ?? "";
  const [c, setC] = useState<Creator | null | undefined>(undefined); const [vids, setVids] = useState<Video[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => { (async () => {
    const [cr, n] = await Promise.all([getCreator(handle), getCountryNames()]); setNames(n); setC(cr);
    if (cr) setVids(await creatorVideos(cr.id));
  })(); }, [handle]);
  if (c === undefined) return <Shell><p className="tt-msg">Chargement…</p></Shell>;
  if (!c) return <Shell><p className="tt-msg">Profil introuvable.</p></Shell>;
  const pf = c.platform === "youtube" ? "YouTube" : c.platform === "tiktok" ? "TikTok" : null;
  return (
    <Shell>
      <section className="tt-hero" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <Avatar c={c} size={84} />
        <div><h1 style={{ margin: 0 }}>{c.public_name}</h1>
          <p style={{ margin: "4px 0" }}>@{c.handle}{pf ? ` · ${pf}` : ""} · {c.country_code ? names[c.country_code] ?? c.country_code : "Monde"}</p>
          <p style={{ margin: 0, fontSize: 13 }}><span className="tt-c">{LISTING_LABEL[c.listing_status]}</span>
            {c.official_subscriber_count != null && ` · ${fmt(c.official_subscriber_count)} abonnés ${pf} (officiel)`}</p>
          {c.listing_status === "referenced" && <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--mut)" }}>Ce profil est référencé gratuitement à partir d’informations publiques. Ce créateur n’est pas partenaire de TUBETOP.</p>}
        </div>
        {c.original_url && <a className="tt-btn" href={c.original_url} target="_blank" rel="noopener noreferrer">Profil original ↗</a>}
      </section>
      {c.bio && <p style={{ color: "#dfe3ee" }}>{c.bio}</p>}
      <PromoLinks creatorId={c.id} />
      <h2>Publications</h2>
      {vids.length ? <div className="tt-grid">{vids.map((v) => <VideoCard key={v.id} v={v} names={names} />)}</div> : <p className="tt-msg">Aucune publication pour le moment.</p>}
    </Shell>
  );
}

export default function CreatorPage() { return <Suspense fallback={null}><CreatorInner /></Suspense>; }
