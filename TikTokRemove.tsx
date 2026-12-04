"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

// Bouton « Retirer mon compte TikTok » pour la page /confidentialite/ :
// révoque l'accès chez TikTok et supprime jetons + statistiques synchronisées.
export default function TikTokRemove() {
  const [logged, setLogged] = useState<boolean | null>(null);
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done" | "error">("idle");
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setLogged(!!data.session)); }, []);

  async function remove() {
    setStep("busy");
    const { error } = await supabase.functions.invoke("tiktok-sync", { body: { action: "disconnect" } });
    setStep(error ? "error" : "done");
  }

  return (
    <div style={{ marginTop: 12 }}>
      {step === "done" && <p className="tt-msg">Votre compte TikTok a été retiré : l’accès est révoqué et vos jetons et statistiques synchronisées sont supprimés.</p>}
      {step === "error" && <p className="tt-msg">Impossible de retirer l’accès pour le moment. Réessayez ou écrivez-nous.</p>}
      {step !== "done" && logged === false && <p className="tt-msg">Connectez-vous d’abord à TUBETOP (avec TikTok) pour retirer votre compte TikTok.</p>}
      {step !== "done" && step !== "confirm" && (
        <button className="tt-btn red" disabled={logged !== true || step === "busy"} onClick={() => setStep("confirm")}>
          {step === "busy" ? "Retrait en cours…" : "Retirer mon compte TikTok"}
        </button>
      )}
      {step === "confirm" && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span className="tt-msg" style={{ width: "100%" }}>Retirer l’accès TikTok et supprimer vos statistiques synchronisées ?</span>
          <button className="tt-btn red" onClick={remove}>Oui, retirer</button>
          <button className="tt-btn" onClick={() => setStep("idle")}>Annuler</button>
        </div>
      )}
    </div>
  );
}
