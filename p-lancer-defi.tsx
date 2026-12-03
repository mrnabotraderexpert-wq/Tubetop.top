"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, fmt } from "@/components/ui";

type Row = Record<string, any>;
const ERR: Record<string, string> = {
  login_required: "Connectez-vous d’abord.", no_creator_profile: "Créez d’abord votre profil créateur dans Mes contenus.",
  bad_title: "Le titre doit faire entre 3 et 120 caractères.", bad_description: "Description trop longue (2 000 caractères maximum).",
  bad_fee: "Les frais de participation doivent être compris entre 500 et 10 000 FCFA.", bad_dates: "Dates invalides : la fin doit suivre le début, dans le futur, et la durée ne peut pas dépasser 31 jours.",
  bad_address: "Indiquez le numéro mobile money où recevoir vos gains.", too_many_pending: "Vous avez déjà 2 défis en attente de validation.",
};
const dFR = (s: string) => new Date(s).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ST: Record<string, string> = { draft: "En attente de validation du paiement", active: "En cours", closed: "Terminé" };

export default function LancerDefi() {
  const [logged, setLogged] = useState<boolean | undefined>(undefined);
  const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [sa, setSa] = useState(""); const [ea, setEa] = useState("");
  const [fee, setFee] = useState("1000"); const [addr, setAddr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Row | null>(null); const [pay, setPay] = useState<Row>({}); const [mine, setMine] = useState<Row[]>([]); const [gains, setGains] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); const u = s.session?.user.id; setLogged(!!u); if (!u) return;
    const { data: p } = await supabase.rpc("tubetop_payment_info"); setPay((p ?? {}) as Row);
    const { data: m } = await supabase.from("challenges").select("id,title,status,starts_at,ends_at,entry_fee,launch_fee").eq("creator_user_id", u).order("created_at", { ascending: false }); setMine((m ?? []) as Row[]);
    const { data: g } = await supabase.from("challenge_launcher_payouts").select("challenge_id,amount,status").eq("user_id", u); setGains((g ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function submit() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("tubetop_request_challenge", { p_title: title, p_description: desc, p_starts: sa ? new Date(sa).toISOString() : null, p_ends: ea ? new Date(ea).toISOString() : null, p_entry_fee: Number(fee), p_address: addr });
    setBusy(false);
    if (error) return setMsg(ERR[error.message] ?? "Demande impossible pour le moment.");
    setDone(data as Row); setTitle(""); setDesc(""); load();
  }

  if (logged === false) return <Shell><h2>Lancer mon défi</h2><div className="tt-box"><p>Connectez-vous pour lancer un défi.</p><a className="tt-btn red" href="/dashboard/profil/">Connexion</a></div></Shell>;
  return (
    <Shell>
      <h2>Lancer mon défi</h2>
      <div className="tt-box"><small style={{ color: "var(--mut)" }}>
        Vous fixez les frais de participation. Ils sont répartis ainsi : 50 % alimentent la cagnotte des trois gagnants, 20 % vous reviennent en tant que lanceur du défi, 30 % servent à l’entretien de la plateforme. Votre défi est publié après réception des frais de lancement{pay["challenge.launch_fee"] != null ? ` (${fmt(Number(pay["challenge.launch_fee"]))} FCFA)` : ""}.
      </small></div>
      {done ? (
        <div className="tt-box" style={{ borderColor: "rgba(245,197,66,.5)" }}>
          <b>Demande enregistrée — code {done.reference}</b>
          <p>Envoyez {fmt(Number(done.launch_fee))} FCFA en mobile money{pay["crown.maya_orange"] ? ` : Orange ${pay["crown.maya_orange"]}` : ""}{pay["crown.maya_moov"] ? ` · Moov ${pay["crown.maya_moov"]}` : ""}, en indiquant le code <b>{done.reference}</b>. Votre défi sera publié dès que le paiement est vérifié par l’équipe.</p>
          <button className="tt-btn" onClick={() => setDone(null)}>Lancer un autre défi</button>
        </div>
      ) : (
        <div className="tt-box"><div className="tt-form">
          <input placeholder="Titre du défi" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea rows={3} placeholder="Description et règles du défi" maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} />
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Début<input type="datetime-local" value={sa} onChange={(e) => setSa(e.target.value)} /></label>
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Fin (31 jours maximum)<input type="datetime-local" value={ea} onChange={(e) => setEa(e.target.value)} /></label>
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Frais de participation en FCFA (500 à 10 000)<input type="number" min={500} max={10000} value={fee} onChange={(e) => setFee(e.target.value)} /></label>
          <input placeholder="Votre numéro mobile money pour recevoir vos 20 %" maxLength={120} value={addr} onChange={(e) => setAddr(e.target.value)} />
          <button className="tt-btn red" disabled={busy} onClick={submit}>{busy ? "Envoi…" : "Envoyer ma demande"}</button>
          <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        </div></div>
      )}
      {mine.length > 0 && <div className="tt-box"><b>Mes défis</b>
        {mine.map((c) => { const g = gains.find((x) => x.challenge_id === c.id); return (
          <p key={c.id} style={{ margin: "8px 0" }}>{c.title} — {ST[c.status] ?? c.status} · {dFR(c.starts_at)} → {dFR(c.ends_at)} · {fmt(c.entry_fee)} FCFA
            {g ? ` · ma part : ${fmt(Number(g.amount))} FCFA (${g.status === "paid" ? "payée" : "à payer"})` : ""}</p>); })}
      </div>}
    </Shell>
  );
}
