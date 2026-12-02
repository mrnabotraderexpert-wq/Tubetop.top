"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { sessionId } from "@/lib/catalog";

type L = { id: string; label: string; url: string; kind: string };
const KIND: Record<string, string> = { promo: "Promo", shop: "Boutique", music: "Musique", website: "Site web", other: "Lien" };
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export default function PromoLinks({ creatorId }: { creatorId: string }) {
  const [links, setLinks] = useState<L[]>([]);
  useEffect(() => {
    supabase.from("creator_links").select("id,label,url,kind").eq("creator_id", creatorId).eq("status", "approved")
      .order("position").order("created_at").then(({ data }) => setLinks((data ?? []) as L[]));
  }, [creatorId]);
  if (!links.length) return null;
  return (
    <div className="tt-box"><h3 style={{ margin: "0 0 10px" }}>Liens du créateur</h3>
      <div className="tt-promo">
        {links.map((l) => (
          // vrai lien <a> : fonctionne sans JavaScript, ouvre dans un nouvel onglet, marqué « sponsored »
          <a key={l.id} className="tt-pl-link" href={l.url} target="_blank" rel="sponsored nofollow noopener noreferrer"
             onClick={() => { supabase.rpc("tubetop_track_link_click", { p_link_id: l.id, p_session: sessionId() ?? null }).then(() => {}); }}>
            <span><b>{l.label}</b><small>{host(l.url)} ↗</small></span>
            <span className="tt-tag">LIEN PROMO · {KIND[l.kind] ?? "Lien"}</span>
          </a>
        ))}
      </div>
      <small style={{ color: "var(--mut)", display: "block", marginTop: 8 }}>Liens externes ajoutés par le créateur et vérifiés par TUBETOP. TUBETOP n’est pas responsable des sites de destination.</small>
    </div>
  );
}
