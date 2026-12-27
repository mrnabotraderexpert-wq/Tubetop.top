"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const sb = createClient(
  "https://mhqxosbrcrglqygzaser.supabase.co",
  "sb_publishable_Sb0nlZpIQ9dnZ9tMyi4Y0g_qu1RaWXE"
);
type Song = { task_id: string; prompt: string; status: string; song_url: string | null };

async function api(body: object) {
  const { data, error } = await sb.functions.invoke("music", { body });
  if (error) {
    const d = await (error as any).context?.json?.().catch(() => null);
    throw new Error(d?.error || error.message);
  }
  return data;
}

export default function Studio() {
  const [email, setEmail] = useState<string | null>(null);
  const [mode, setMode] = useState("login");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [songs, setSongs] = useState<Song[]>([]);

  const [credits, setCredits] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [tick, setTick] = useState(0);
  const wallet = () => api({ action: "balance" }).then(d => { setCredits(d.credits); setWaiting(d.waiting); }).catch(e => setMsg(e.message));
  useEffect(() => { if (email) wallet(); }, [email]);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => wallet().then(() => setTick(n => n + 1)), 8000);
    return () => clearTimeout(t);
  }, [waiting, tick]);
  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setMsg("");
    try {
      await api({ action: "pay", ...f });
      setMsg("Demande envoyée. Validez sur votre téléphone.");
      setWaiting(true);
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  const load = async () => {
    const { data } = await sb.from("music_generations").select("task_id,prompt,status,song_url").order("created_at", { ascending: false }).limit(30);
    setSongs((data as Song[]) || []);
  };
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_e, s) => setEmail(s?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (email) load(); else setSongs([]); }, [email]);
  useEffect(() => {
    const pending = songs.filter(s => s.task_id && !["SUCCESS", "FAILURE"].includes(s.status));
    if (!pending.length) return;
    const t = setTimeout(async () => {
      for (const s of pending) await api({ task_id: s.task_id }).catch(e => setMsg(e.message));
      load();
    }, 12000);
    return () => clearTimeout(t);
  }, [songs]);

  async function auth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as { email: string; password: string };
    const { data, error } = mode === "login" ? await sb.auth.signInWithPassword(f) : await sb.auth.signUp(f);
    setMsg(error ? error.message : data.session ? "" : "Vérifiez votre e-mail pour confirmer le compte.");
  }
  async function generate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!f.prompt.trim() && !f.lyrics.trim()) return setMsg("Décrivez la chanson ou ajoutez des paroles.");
    setBusy(true); setMsg("");
    try {
      await api({
        prompt: `${f.prompt}. Genre: ${f.style}. Langue chantée: ${f.lang}. ${f.voice}.`,
        lyrics: f.lyrics, instrumental: !!f.instrumental,
      });
      setMsg("Composition en cours…");
      await load();
      await wallet();
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  const options = (name: string, label: string, list: string) =>
    <label>{label}<select name={name}>{list.split(",").map(o => <option key={o}>{o}</option>)}</select></label>;

  return <main>
    <header><span className="brand"><span className="brandmark">T</span><span>TubeTop</span></span>
      {email && <button className="ghost" onClick={() => sb.auth.signOut()}>Déconnexion</button>}</header>
    <section className="hero"><div className="eyebrow">✦ STUDIO DE CRÉATION MUSICALE IA</div>
      <h1>Le son de demain.<br /><span>À portée d’idée.</span></h1></section>
    {!email ? <form className="panel auth" onSubmit={auth}>
      <div className="tabs">{[["login", "Connexion"], ["register", "Créer un compte"]].map(([m, l]) =>
        <button type="button" key={m} className={"tab" + (mode === m ? " active" : "")} onClick={() => setMode(m)}>{l}</button>)}</div>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" minLength={8} required /></label>
      <button className="primary wide">Continuer →</button><p className="notice">{msg}</p>
    </form> : <section className="studio">
      <form className="panel" onSubmit={pay}>
        <p><strong>Crédits : {credits} chanson(s)</strong></p>
        <div className="two"><label>Opérateur<select name="operateur"><option value="orange">Orange Money</option><option value="moov">Moov Money</option></select></label>
          <label>Numéro<input name="numero" type="tel" required placeholder="8 chiffres" /></label></div>
        <button className="primary wide" disabled={busy}>Payer 1 000 FCFA (3 chansons)</button>
        {waiting && <button type="button" className="ghost" onClick={wallet}>Vérifier mon paiement</button>}
      </form>
      <form className="panel" onSubmit={generate}>
        <label>Décrivez votre chanson<textarea name="prompt" rows={3} /></label>
        <div className="two">{options("style", "Style", "Afrobeat,Mandingue,Rap,R&B,Gospel,Reggae,Pop,Amapiano,Acoustique")}
          {options("lang", "Langue", "Français,Bambara,Anglais,Arabe,Soninké,Peul,Songhaï,Wolof")}</div>
        <label>Paroles (facultatif)<textarea name="lyrics" rows={4} /></label>
        {options("voice", "Voix", "Voix au choix de l’IA,Voix masculine,Voix féminine")}
        <label className="check"><input type="checkbox" name="instrumental" /> Instrumental</label>
        <button className="primary wide" disabled={busy}>{busy ? "Envoi…" : "✦ Générer ma chanson"}</button>
        <p className="notice">{msg}</p>
      </form>
      <div className="section-head history-head"><h2>Mes créations</h2></div>
      <div className="history">{songs.map(s => <div className="history-item" key={s.task_id}>
        <div><strong>{s.prompt.slice(0, 72)}</strong><small>{s.status}</small>
          {s.song_url && <><audio controls src={s.song_url} /><a href={s.song_url} target="_blank" rel="noreferrer">Télécharger ↓</a></>}</div>
      </div>)}</div>
    </section>}
    <footer>© TubeTop</footer>
  </main>;
}
