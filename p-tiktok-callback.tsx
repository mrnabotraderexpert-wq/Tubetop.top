"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell } from "@/components/ui";

// Page de retour de TikTok : https://tonsite.com/auth/tiktok/  (à déclarer comme Redirect URI dans TikTok)
export default function TikTokCallback() {
  const [msg, setMsg] = useState("Connexion avec TikTok en cours…"); const [fail, setFail] = useState(false);
  useEffect(() => {
    (async () => {
      const q = new URLSearchParams(window.location.search);
      const code = q.get("code"); const state = q.get("state");
      const saved = sessionStorage.getItem("tt_state");
      sessionStorage.removeItem("tt_state");
      if (q.get("error") || !code) { setFail(true); return setMsg("Connexion TikTok annulée."); }
      if (!state || !saved || state !== saved) { setFail(true); return setMsg("Session expirée ou invalide. Réessayez."); }
      try {
        const redirect_uri = window.location.origin + "/auth/tiktok/";
        const { data, error } = await supabase.functions.invoke("tiktok-auth", { body: { action: "exchange", code, redirect_uri } });
        if (error || !data?.token_hash) throw new Error(data?.error ?? error?.message ?? "échec");
        const v = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: "magiclink" });
        if (v.error) throw v.error;
        const back = sessionStorage.getItem("tt_return"); sessionStorage.removeItem("tt_return");
        window.location.replace(back && back.startsWith("/") && !back.startsWith("//") ? back : "/dashboard/profil/");
      } catch { setFail(true); setMsg("Impossible de finaliser la connexion TikTok. Réessayez ou utilisez votre e-mail."); }
    })();
  }, []);
  return <Shell><h2>Connexion TikTok</h2><p className="tt-msg">{msg}</p>{fail && <a className="tt-btn red" href="/dashboard/profil/">Retour à la connexion</a>}</Shell>;
}
