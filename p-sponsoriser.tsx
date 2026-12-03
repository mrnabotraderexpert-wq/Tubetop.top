"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Shell, fmt } from "@/components/ui";

type Row = Record<string, any>;
const ERR: Record<string, string> = {
  login_required: "Connectez-vous d’abord.", bad_name: "Le nom doit faire entre 2 et 80 caractères.",
  bad_url: "Le logo et le lien doivent commencer par https://.", amount_too_low: "Montant inférieur au minimum.", amount_too_high: "Montant trop élevé.",
  bad_challenge: "Ce défi n’est plus ouvert.", too_many_pending: "Vous avez déjà 3 demandes en attente.",
};

export default function Sponsoriser() {
  const [logged, setLogged] = useState<boolean | undefined>(undefined);
  const [name, setName] = useState(""); const [logo, setLogo] = useState(""); const [link, setLink] = useState(""); const [amount, setAmount] = useState("");
  const [ch, setCh] = useState(""); const [chs, setChs] = useState<Row[]>([]); const [pay, setPay] = useState<Row>({});
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState<Row | null>(null);

  const load = useCallback(async () => {
    const { data: s } = await supabase.auth.getSession(); setLogged(!!s.session); if (!s.session) return;
    const { data: p } = await supabase.rpc("tubetop_payment_info"); setPay((p ?? {}) as Row);
    const { data: c } = await supabase.from("challenges").select("id,title,ends_at").eq("status", "active").gt("ends_at", new Date().toISOString()); setChs((c ?? []) as Row[]);
  }, []);
  useEffect(() => { load(); }, [load]);
  const min = Number(pay["crown.sponsor_min_amount"] ?? 5000);

  async function submit() {
    setBusy(true); setMsg("");
    const { data, error } = await supabase.rpc("tubetop_submit_sponsor", { p_name: name, p_logo: logo, p_link: link, p_amount: Number(amount), p_challenge: ch || null });
    setBusy(false);
    if (error) return setMsg(ERR[error.message] ?? "Demande impossible pour le moment.");
    setDone({ ...(data as Row), amount: Number(amount) });
  }

  if (logged === false) return <Shell><h2>Devenir sponsor</h2><div className="tt-box"><p>Connectez-vous pour sponsoriser.</p><a className="tt-btn red" href="/dashboard/profil/">Connexion</a></div></Shell>;
  return (
    <Shell>
      <h2>Devenir sponsor</h2>
      <div className="tt-box"><small style={{ color: "var(--mut)" }}>
        Tout le monde peut sponsoriser : vous choisissez votre montant (minimum {fmt(min)} FCFA). Votre logo et votre lien apparaissent dans l’espace sponsors du site pendant 7 jours après validation du paiement. Si vous choisissez un défi, votre montant s’ajoute à sa cagnotte.
      </small></div>
      {done ? (
        <div className="tt-box" style={{ borderColor: "rgba(245,197,66,.5)" }}>
          <b>Demande enregistrée — code {done.reference}</b>
          <p>Envoyez {fmt(done.amount)} FCFA en mobile money{pay["crown.maya_orange"] ? ` : Orange ${pay["crown.maya_orange"]}` : ""}{pay["crown.maya_moov"] ? ` · Moov ${pay["crown.maya_moov"]}` : ""}, en indiquant le code <b>{done.reference}</b>. Votre sponsoring sera affiché dès que le paiement est vérifié.</p>
        </div>
      ) : (
        <div className="tt-box"><div className="tt-form">
          <input placeholder="Nom du sponsor" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          <input placeholder="Adresse du logo (https://…)" maxLength={500} value={logo} onChange={(e) => setLogo(e.target.value)} />
          <input placeholder="Lien du site (https://…)" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} />
          <label style={{ fontSize: 12, color: "var(--mut)" }}>Montant en FCFA (minimum {fmt(min)})<input type="number" min={min} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <select value={ch} onChange={(e) => setCh(e.target.value)}><option value="">Sponsoring général du site</option>{chs.map((c) => <option key={c.id} value={c.id}>Ajouter à la cagnotte : {c.title}</option>)}</select>
          <button className="tt-btn red" disabled={busy} onClick={submit}>{busy ? "Envoi…" : "Envoyer ma demande"}</button>
          <p className="tt-msg" style={{ margin: 0 }}>{msg}</p>
        </div></div>
      )}
    </Shell>
  );
}
