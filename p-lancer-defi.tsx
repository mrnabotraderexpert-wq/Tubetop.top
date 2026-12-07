"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, fmt, ImageUpload, CategoryPicker } from "@/components/ui";

type Row = Record<string, any>;
const ERR: Record<string, string> = {
  login_required: "Connectez-vous d’abord.", no_creator_profile: "Créez d’abord votre profil créateur dans Mes contenus.",
  bad_title: "Le titre doit faire entre 3 et 120 caractères.", bad_description: "Description trop longue (2 000 caractères maximum).",
  bad_fee: "Les frais de participation doivent être compris entre 500 et 10 000 FCFA.", bad_dates: "Dates invalides : la fin doit suivre le début, dans le futur, et la durée ne peut pas dépasser 31 jours.",
  bad_address: "Indiquez le numéro mobile money où recevoir vos gains.", too_many_pending: "Vous avez déjà 2 défis en attente de validation.",
  maya_bad_response: "Le service de paiement ne répond pas correctement. Réessayez dans un instant.", maya_not_configured: "Le paiement automatique n’est pas encore ouvert. Réessayez plus tard.",
  challenge_expired: "La date de fin de ce défi est dépassée : créez-en un nouveau.",
};
const dFR = (s: string) => new Date(s).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ST: Record<string, string> = { draft: "En attente du paiement", active: "En cours", closed: "Terminé" };

export default function LancerDefi() {
  const [logged, setLogged] = useState<boolean | undefined>(undefined);
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [sa, setSa] = useState(""); const [ea, setEa] = useState("");
  const [fee, setFee] = useState("1000"); const [addr, setAddr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState(""); const [img, setImg] = useState(""); const [vlink, setVlink] = useState("");
  const [pay, setPay] = useState<Row>({}); const [mine, setMine] = useState<Row[]>([]); const [gains, setGains] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); const u = s.session?.user.id; setLogged(!!u); if (!u) return;
    const { data: p } = await supabase.rpc("tubetop_payment_info"); setPay((p ?? {}) as Row);
    const { data: m } = await supabase.from("challenges").select("id,title,status,starts_at,ends_at,entry_fee,launch_fee,launch_paid").eq("creator_user_id", u).order("created_at", { ascending: false }); setMine((m ?? []) as Row[]);
    const { data: g } = await supabase.from("challenge_launcher_payouts").select("challenge_id,amount,status").eq("user_id", u); setGains((g ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  // Crée (ou récupère) le lien Maya-Pay des frais de lancement d'un défi
  async function payLaunch(id: string) {
    const { data, error } = await supabase.functions.invoke("crown-maya", { body: { action: "launch_create", challenge_id: id } });
    if (error || data?.error) {
      const code = data?.error ?? (await (error as any)?.context?.json?.().catch(() => null))?.error;
      setMsg(ERR[code] ?? "Paiement indisponible pour le moment."); return;
    }
    if (data?.status === "approved") { load(); return; }
    if (data?.pay_url) window.location.href = data.pay_url;
  }

  // Une fois le paiement des frais de lancement validé, le lanceur publie lui-même son défi
  async function publish(id: string) {
    const { error } = await supabase.rpc("tubetop_publish_launched_challenge", { p_id: id });
    setMsg(error ? "Publication impossible : le défi a expiré ou le paiement n’est pas encore validé." : "Votre défi est publié !");
    load();
  }

  async function submit() {
    if (!cat) return setMsg("Choisissez une catégorie pour votre défi.");
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("tubetop_request_challenge", { p_title: title, p_description: desc, p_starts: sa ? new Date(sa).toISOString() : null, p_ends: ea ? new Date(ea).toISOString() : null, p_entry_fee: Number(fee), p_address: addr });
    if (error) { setBusy(false); return setMsg(ERR[error.message] ?? "Demande impossible pour le moment."); }
    await supabase.rpc("tubetop_set_challenge_category", { p_id: (data as Row).id, p_category: cat });
    const media = await supabase.rpc("tubetop_set_challenge_media", { p_id: (data as Row).id, p_image: img || null, p_video: vlink.trim() || null });
    if (media.error) setMsg("Défi créé, mais l’image ou la vidéo n’ont pas pu être enregistrées.");
    setTitle(""); setDesc(""); setImg(""); setVlink(""); setCat(""); load();
    await payLaunch((data as Row).id);
    setBusy(false);
  }

  // Confirmation automatique : vérifie les paiements Maya-Pay en attente tant qu'un défi attend son paiement
  const hasDraft = mine.some((c) => c.status === "draft" && !c.launch_paid);
  useEffect(() => {
    if (!hasDraft) return;
    const t = setInterval(async () => { await supabase.functions.invoke("crown-maya", { body: { action: "sync" } }); load(); }, 6000);
    return () => clearInterval(t);
  }, [hasDraft, load]);

  if (logged === false) return <Shell><h2>Lancer mon défi</h2><div className="tt-box"><p>Connectez-vous pour lancer un défi.</p><a className="tt-btn red" href="/dashboard/profil/">Connexion</a></div></Shell>;
  return (
    <Shell>
      <h2>Lancer mon défi</h2>
      <div className="tt-box"><small style={{ color: "var(--mut)" }}>
        Vous fixez les frais de participation. Ils sont répartis ainsi : 50 % alimentent la cagnotte des trois gagnants, 20 % vous reviennent en tant que lanceur du défi, 30 % servent à l’entretien de la plateforme. Dès que le paiement des frais de lancement est confirmé, un bouton « Publier mon défi » apparaît ci-dessous : touchez-le pour mettre votre défi en ligne{pay["challenge.launch_fee"] != null ? ` (${fmt(Number(pay["challenge.launch_fee"]))} FCFA)` : ""}.
      </small></div>
        <div className="tt-box"><div className="tt-form">
          <input placeholder="Titre du défi" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea rows={3} placeholder="Description et règles du défi" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} />
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Début<input type="datetime-local" value={sa} onChange={(e) => setSa(e.target.value)} /></label>
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin (31 jours maximum)<input type="datetime-local" value={ea} onChange={(e) => setEa(e.target.value)} /></label>
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Frais de participation en FCFA (500 à 10 000)<input type="number" min={500} max={10000} value={fee} onChange={(e) => setFee(e.target.value)} /></label>
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Catégorie du défi (touchez + pour en proposer une autre)</label>
          <CategoryPicker value={cat} onChange={setCat} />
          <ImageUpload value={img} onChange={setImg} label="Ajouter une image du défi" />
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Vidéo du défi (facultatif) : lien d’une vidéo TikTok ou YouTube qui présente votre défi<input placeholder="https://www.tiktok.com/@vous/video/…" maxLength={300} value={vlink} onChange={(e) => setVlink(e.target.value)} /></label>
          <input placeholder="Votre numéro mobile money pour recevoir vos 20 %" maxLength={120} value={addr} onChange={(e) => setAddr(e.target.value)} />
          {title.trim().length >= 3 && Number(fee) >= 500 && sa && ea && new Date(ea) > new Date(sa) && (
            <div className="tt-box" style={{ margin: 0, padding: 12 }}>
              <b>Récapitulatif avant paiement</b>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--mut)" }}>
                Défi « {title.trim()} » · du {dFR(new Date(sa).toISOString())} au {dFR(new Date(ea).toISOString())} ({Math.max(1, Math.round((new Date(ea).getTime() - new Date(sa).getTime()) / 864e5))} jour(s)).<br />
                Frais de participation : <b>{fmt(Number(fee))} FCFA</b> · votre part (20 %) : <b>{fmt(Math.floor(Number(fee) * 0.2))} FCFA</b> par participant.<br />
                À payer maintenant : <b>{pay["challenge.launch_fee"] != null ? `${fmt(Number(pay["challenge.launch_fee"]))} FCFA` : "frais de lancement"}</b> par Maya-Pay (Orange ou Moov).
              </p>
            </div>
          )}
          <button className="tt-btn red" disabled={busy} onClick={submit}>{busy ? "Redirection…" : "Payer et lancer mon défi"}</button>
          <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        </div></div>
      {mine.length > 0 && <div className="tt-box"><b>Mes défis</b>
        {mine.map((c) => { const g = gains.find((x) => x.challenge_id === c.id); return (
          <p key={c.id} style={{ margin: "8px 0" }}>{c.title} — {c.status === "draft" && new Date(c.ends_at).getTime() <= Date.now() ? "Expiré (non publié)" : c.status === "draft" && c.launch_paid ? "Paiement validé — prêt à publier" : (ST[c.status] ?? c.status)} · {dFR(c.starts_at)} → {dFR(c.ends_at)} · {fmt(c.entry_fee)} FCFA
            {c.status === "draft" && c.launch_paid && new Date(c.ends_at).getTime() > Date.now() && <> · <button className="tt-btn red" onClick={() => publish(c.id)}>Publier mon défi</button></>}
            {c.status === "draft" && !c.launch_paid && new Date(c.ends_at).getTime() > Date.now() && <> · <a href="#" onClick={(e) => { e.preventDefault(); payLaunch(c.id); }}>Payer {fmt(Number(c.launch_fee))} FCFA</a></>}
            {g ? ` · ma part : ${fmt(Number(g.amount))} FCFA (${g.status === "paid" ? "payée" : "à payer"})` : ""}</p>); })}
      </div>}
    </Shell>
  );
}
