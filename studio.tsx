"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Lu avant la création du client, qui efface ensuite l'adresse.
const lienRecuperation = typeof window !== "undefined" && window.location.hash.includes("type=recovery");
const sb = createClient(
  "https://mhqxosbrcrglqygzaser.supabase.co",
  "sb_publishable_Sb0nlZpIQ9dnZ9tMyi4Y0g_qu1RaWXE"
);
type Song = { task_id: string; prompt: string; status: string; song_url: string | null };

async function api(body: object, fn = "music") {
  const { data, error } = await sb.functions.invoke(fn, { body });
  if (error) {
    const d = await (error as any).context?.json?.().catch(() => null);
    throw new Error(d?.error || error.message);
  }
  return data;
}

// Pochette dessinée à partir de l'identifiant : unique et gratuite.
const cover = (id: string) => {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = 190 + h % 140, b = 190 + (h >> 8) % 140;
  return { background: `radial-gradient(circle at ${20 + h % 60}% ${20 + (h >> 4) % 60}%, hsl(${a} 95% 68%), transparent 55%), linear-gradient(${h % 360}deg, hsl(${b} 75% 38%), #0b0826)` };
};

// Treblo n'accepte pas le format du navigateur : on convertit en WAV mono, puis en base64.
async function toWav(blob: Blob) {
  const ctx = new AudioContext();
  const src = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  if (src.duration < 10) throw new Error("Enregistrez au moins 10 secondes.");
  const rate = 22050, off = new OfflineAudioContext(1, Math.floor(Math.min(src.duration, 75) * rate), rate);
  const node = off.createBufferSource(); node.buffer = src; node.connect(off.destination); node.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const txt = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); txt(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  txt(36, "data"); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(new Blob([v.buffer])); });
}

const WHATSAPP = "https://chat.whatsapp.com/CXgBpxip6sAEAa93jZ9n9P?s=cl&p=a&iam=2";

export default function Studio() {
  const [voix, setVoix] = useState("");
  const [accord, setAccord] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const keep = async (b: Blob) => {
    try { setVoix(await toWav(b)); setMsg("Voix enregistrée."); }
    catch (e: any) { setVoix(""); setMsg(e.message || "Audio illisible."); }
  };
  async function record() {
    if (recording) return rec.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream), parts: Blob[] = [];
      r.ondataavailable = e => parts.push(e.data);
      const timer = setTimeout(() => r.state === "recording" && r.stop(), 45000);
      r.onstop = () => { clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); setRecording(false); keep(new Blob(parts, { type: r.mimeType })); };
      rec.current = r; r.start(); setRecording(true); setVoix(""); setMsg("Chantez maintenant (10 à 45 secondes)…");
    } catch { setMsg("Autorisez le micro pour enregistrer votre voix."); }
  }
  const [current, setCurrent] = useState<Song | null>(null);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const ready = (l: Song[]) => l.filter(s => s.song_url);
  const play = (s: Song) => { setCurrent(s); const a = player.current!; a.src = s.song_url!; a.play().catch(() => {}); };
  const step = (n: number) => { const l = ready(songs); if (l.length) play(l[(l.findIndex(x => x.task_id === current?.task_id) + n + l.length) % l.length]); };
  const toggle = () => { const a = player.current!; if (!current) return step(1); a.paused ? a.play() : a.pause(); };
  const go = (id: string) => document.getElementById(id)?.scrollIntoView();
  const [email, setEmail] = useState<string | null>(null);
  const [mode, setMode] = useState("login");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [songs, setSongs] = useState<Song[]>([]);

  const [credits, setCredits] = useState(0);
  const [offert, setOffert] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [tick, setTick] = useState(0);
  const [recovery, setRecovery] = useState(lienRecuperation);
  const wallet = () => api({ action: "balance" }).then(d => { setCredits(d.credits); setOffert(!!d.offert); setWaiting(d.waiting); }).catch(e => setMsg(e.message));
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
    const { data } = sb.auth.onAuthStateChange((ev, s) => { if (ev === "PASSWORD_RECOVERY") setRecovery(true); setEmail(s?.user.email ?? null); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (email) load(); else { setSongs([]); setCurrent(null); player.current?.pause(); } }, [email]);
  useEffect(() => {
    const pending = songs.filter(s => s.task_id && !["SUCCESS", "FAILURE"].includes(s.status));
    if (!pending.length) return;
    const t = setTimeout(async () => {
      for (const s of pending) await api({ task_id: s.task_id }).catch(e => setMsg(e.message));
      load();
    }, 12000);
    return () => clearTimeout(t);
  }, [songs]);

  async function oublie(form: HTMLFormElement) {
    const champ = form.elements.namedItem("email") as HTMLInputElement;
    if (!champ.value || !champ.checkValidity()) return setMsg("Saisissez d'abord votre e-mail.");
    setBusy(true);
    const { error } = await sb.auth.resetPasswordForEmail(champ.value, { redirectTo: window.location.origin + window.location.pathname });
    setMsg(error ? "Envoi impossible. Réessayez plus tard." : "Si ce compte existe, un lien vient d'être envoyé par e-mail.");
    setBusy(false);
  }
  async function nouveauMotDePasse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await sb.auth.updateUser({ password });
    if (error) return setMsg("Impossible de changer le mot de passe. Demandez un nouveau lien.");
    setRecovery(false); setMsg("Mot de passe modifié.");
  }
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
    if (recording) return setMsg("Arrêtez d'abord l'enregistrement.");
    if (voix && !f.instrumental && !accord) return setMsg("Cochez la case d'accord pour la voix.");
    setBusy(true); setMsg("");
    try {
      await api({
        ...(voix && !f.instrumental ? { voix, accord } : {}),
        prompt: `${f.titre}. ${f.prompt}. Genre: ${f.style}. Langue chantée: ${f.lang}. ${f.voice}.`,
        lyrics: f.lyrics, instrumental: !!f.instrumental,
      });
      setMsg("Composition en cours…");
      await load();
      await wallet();
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  async function write(form: HTMLFormElement) {
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!f.titre.trim() || !f.prompt.trim()) return setMsg("Donnez un titre et expliquez votre chanson.");
    setBusy(true); setMsg("TubeTop IA écrit…");
    try {
      const d = await api(f, "paroles");
      (form.elements.namedItem("lyrics") as HTMLTextAreaElement).value = d.lyrics;
      setMsg("Relisez, corrigez, puis validez.");
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  const options = (name: string, label: string, list: string) =>
    <label>{label}<select name={name}>{list.split(",").map(o => <option key={o}>{o}</option>)}</select></label>;

  return <main>
    <header><span className="brand"><span className="brandmark">T</span><span>TubeTop</span></span>
      {email && <button className="ghost" onClick={() => sb.auth.signOut()}>Déconnexion</button>}</header>
    <div className="deck">
      <div className="wave" aria-hidden="true">{Array.from({ length: 56 }, (_, n) => <i key={n} style={{ height: 12 + Math.abs(Math.sin(n * 0.7) * Math.cos(n * 0.23)) * 88 + "%" }} />)}</div>
      <button className={"orb" + (busy ? " busy" : "")} onClick={() => go("creer")}><span>✦</span>Créer</button>
      <h1>Votre idée devient une chanson</h1>
    </div>
    {recovery && email ? <form className="panel auth" onSubmit={nouveauMotDePasse}>
      <label>Nouveau mot de passe<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
      <button className="primary wide">Enregistrer</button><p className="notice">{msg}</p>
    </form> : !email ? <form id="creer" className="panel auth" onSubmit={auth}>
      <div className="tabs">{[["login", "Connexion"], ["register", "Créer un compte"]].map(([m, l]) =>
        <button type="button" key={m} className={"tab" + (mode === m ? " active" : "")} onClick={() => setMode(m)}>{l}</button>)}</div>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" minLength={8} required /></label>
      <button className="primary wide">Continuer →</button>
      {mode === "login" && <button type="button" className="ghost" disabled={busy} onClick={e => oublie(e.currentTarget.form!)}>Mot de passe oublié ?</button>}<p className="notice">{msg}</p>
    </form> : <section className="studio">
      <form id="credits" className="panel" onSubmit={pay}>
        <p><strong>Crédits : {credits} chanson(s)</strong></p>
        {offert && <p>🎁 1 chanson offerte disponible (sans votre voix, 20 offertes par jour).</p>}
        <div className="two"><label>Opérateur<select name="operateur"><option value="orange">Orange Money</option><option value="moov">Moov Money</option></select></label>
          <label>Numéro<input name="numero" type="tel" required placeholder="8 chiffres" /></label></div>
        <button className="primary wide" disabled={busy}>Payer 1 000 FCFA (3 chansons)</button>
        {waiting && <button type="button" className="ghost" onClick={wallet}>Vérifier mon paiement</button>}
      </form>
      <form id="creer" className="panel" onSubmit={generate}>
        <label>Titre<input name="titre" maxLength={80} /></label>
        <label>Expliquez votre chanson<textarea name="prompt" rows={3} /></label>
        <div className="two">{options("style", "Style", "Afrobeat,Mandingue,Rap,R&B,Gospel,Reggae,Pop,Amapiano,Acoustique")}
          {options("lang", "Langue", "Français,Bambara,Anglais,Arabe,Soninké,Peul,Songhaï,Wolof")}</div>
        <label>Ce que vous voulez optimiser<input name="optimiser" maxLength={200} placeholder="Refrain, rimes, émotion, noms…" /></label>
        <button type="button" className="ghost" disabled={busy} onClick={e => write(e.currentTarget.form!)}>✦ Générer avec TubeTop IA</button>
        <label>Paroles (modifiables)<textarea name="lyrics" rows={10} maxLength={4000} /></label>
        {options("voice", "Voix", "Voix au choix de l’IA,Voix masculine,Voix féminine")}
        <fieldset className="voice">
          <legend>🎤 Chanter avec ma voix (2 crédits)</legend>
          <button type="button" className="ghost" onClick={record}>{recording ? "■ Arrêter" : voix ? "Réenregistrer" : "● Enregistrer ma voix"}</button>
          <label>Ou choisir un fichier audio<input type="file" accept="audio/*" onChange={e => { const x = e.target.files?.[0]; if (x) keep(x); }} /></label>
          {voix && <>
            <label className="check"><input type="checkbox" checked={accord} onChange={e => setAccord(e.target.checked)} /> C’est ma voix, ou j’ai l’accord de la personne</label>
            <button type="button" className="ghost" onClick={() => { setVoix(""); setAccord(false); }}>Retirer la voix</button>
          </>}
          <small>L’enregistrement est envoyé à Treblo pour créer la chanson.</small>
        </fieldset>
        <label className="check"><input type="checkbox" name="instrumental" /> Instrumental</label>
        <button className="primary wide" disabled={busy}>{busy ? "Envoi…" : "✓ Valider et générer la musique"}</button>
        <p className="notice">{msg}</p>
      </form>
      <div id="sons" className="section-head history-head"><h2>Mes créations</h2></div>
      <p className="notice">Téléchargez vos chansons : les liens expirent au bout de 7 jours.</p>
      <div className="history">{songs.length === 0 && <p>Aucune chanson. Touchez « Créer » pour composer la première.</p>}
        {songs.map(s => <div className="history-item" key={s.task_id}>
          <button className="art" style={cover(s.task_id || s.prompt)} disabled={!s.song_url} onClick={() => play(s)} aria-label="Écouter">{s.song_url ? "▶" : "…"}</button>
          <div><strong>{s.prompt.slice(0, 60)}</strong><small>{s.status === "SUCCESS" ? "Prête" : s.status === "FAILURE" ? "Échec, crédit rendu" : "Composition en cours"}</small></div>
          {s.song_url && <a href={s.song_url} target="_blank" rel="noreferrer" aria-label="Télécharger">↓</a>}
        </div>)}</div>
    </section>}
    <audio ref={player} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => step(1)} />
    {email && <div className="dock">
      <div className="player">
        <div className="art" style={cover(current?.task_id || "tubetop")} />
        <strong>{current ? current.prompt.slice(0, 40) : "Choisissez une chanson"}</strong>
        <button onClick={() => step(-1)} aria-label="Précédente">⏮</button>
        <button className="play" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"}>{playing ? "❚❚" : "▶"}</button>
        <button onClick={() => step(1)} aria-label="Suivante">⏭</button>
      </div>
      <nav>{[["creer", "✦ Créer"], ["sons", "♫ Mes sons"], ["credits", "◎ Crédits"]].map(([id, l]) => <button key={id} onClick={() => go(id)}>{l}</button>)}</nav>
    </div>}
    <a className={"wa" + (email ? " haut" : "")} href={WHATSAPP} target="_blank" rel="noopener noreferrer">
      <span aria-hidden="true">💬</span> Aide WhatsApp
    </a>
    <footer>© TubeTop · Musique générée avec <a href="https://treblo.com" target="_blank" rel="noreferrer">Treblo</a></footer>
  </main>;
}
