"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { IcTikTok } from "@/components/ui";

// Bouton « Continuer avec TikTok » (Login Kit). À placer sous le formulaire de connexion.
export default function TikTokLogin({ label = "Continuer avec TikTok" }: { label?: string }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try {
      const state = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      sessionStorage.setItem("tt_state", state);
      sessionStorage.setItem("tt_return", window.location.pathname + window.location.search);
      const redirect_uri = window.location.origin + "/auth/tiktok/";
      const { data, error } = await supabase.functions.invoke("tiktok-auth", { body: { action: "url", redirect_uri, state } });
      if (error || !data?.url) throw new Error(error?.message ?? "indisponible");
      window.location.href = data.url;
    } catch { setErr("Connexion TikTok indisponible pour le moment."); setBusy(false); }
  }
  return (
    <>
      <button className="tt-btn" disabled={busy} onClick={go} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%" }}>
        <IcTikTok s={18} />{busy ? "Redirection…" : label}
      </button>
      {err && <p className="tt-msg" style={{ margin: 0 }}>{err}</p>}
    </>
  );
}
