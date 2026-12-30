"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import Voices, { ameliorer, type Voix } from "./voix";

// Lu avant la création du client, qui efface ensuite l'adresse.
const lienRecuperation = typeof window !== "undefined" && window.location.hash.includes("type=recovery");
const lienConfirmation = typeof window !== "undefined" && window.location.hash.includes("type=signup");
const lienErreur = typeof window !== "undefined" && window.location.hash.includes("error_code=");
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

// Treblo n'accepte pas le format du navigateur : on convertit en WAV mono, puis en base64.
async function toWav(blob: Blob) {
  const ctx = new AudioContext();
  const src = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  if (src.duration < 10) throw new Error("Enregistrez au moins 10 secondes.");
  const rate = 22050, off = new OfflineAudioContext(1, Math.floor(Math.min(src.duration, 75) * rate), rate);
  const node = off.createBufferSource(); node.buffer = src; node.connect(off.destination); node.start();
  const pcm = await ameliorer((await off.startRendering()).getChannelData(0), rate);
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

const APK = "https://github.com/mrnabotraderexpert-wq/Tubetop.top/releases/latest/download/tubetop.apk";

const ICONS: Record<string, string> = {
  accueil: "M3 11.5 12 3l9 8.500V21h-6v-6H9v6H3z",
  creer: "M3 18.500 13.500 8l2.500 2.500L5.500 21zM17 2l1.200 3 3 1.200-3 1.200L17 10.400l-1.200-3-3-1.200 3-1.200zM8 2.500l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8zM19.500 13l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z",
  sons: "M9 4l12-2.500V16a3.500 3 0 1 1-2.500-2.900V6.600L11.500 8v11a3.500 3 0 1 1-2.500-2.900z",
  credits: "M4 4h14a2 2 0 0 1 2 2v1h-6a5 5 0 0 0 0 10h6v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm10 5h8v6h-8a3 3 0 0 1 0-6z",
  params: "M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM3 21c0-4.500 4-7 9-7s9 2.500 9 7v1H3z",
  stats: "M3 13h4v9H3zM10 8h4v14h-4zM17 2h4v20h-4z",
  couronne: "M3 7l5 4 4-7 4 7 5-4-2 12H5z",
  pieces: "M15 2c3.900 0 7 1.100 7 2.500S18.900 7 15 7 8 5.900 8 4.500 11.100 2 15 2zM8 7c1.500 1.200 4 1.800 7 1.800s5.500-.6 7-1.800v3c0 1.400-3.100 2.500-7 2.500S8 11.400 8 10zM9 12c3.900 0 7 1.100 7 2.500S12.900 17 9 17s-7-1.100-7-2.500S5.100 12 9 12zM2 17c1.500 1.200 4 1.800 7 1.800s5.500-.6 7-1.800v2.500C16 20.900 12.900 22 9 22s-7-1.100-7-2.500z",
};
Object.assign(ICONS, {
  wallet: "M4 4h13a2 2 0 0 1 2 2v1h1a2 2 0 0 1 2 2v2h-6a3.5 3.5 0 0 0 0 7h6v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  micro: "M17 2a5 5 0 0 1 3.5 8.500L15 16l-7-7 5.500-5.500A5 5 0 0 1 17 2zM7 10l7 7-3 1.500-3 3.500-4-1-1-4 3.500-3z",
  gens: "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 21c0-5 2.500-8 6-8s6 3 6 8zM0 19c0-3.500 2-5 6-5-1.500 1.500-2 3-2 5zM24 19c0-3.500-2-5-6-5 1.500 1.500 2 3 2 5z",
  cadeau: "M7.500 2C10 2 11.500 4 12 6c.5-2 2-4 4.500-4a3 3 0 0 1 2 5H22v5H13V7h-2v5H2V7h3.500a3 3 0 0 1 2-5zM3 14h8v8H3zM13 14h8v8h-8z",
  roue: "M10 1h4l.6 3 1.900.8 2.600-1.700 2.800 2.800-1.700 2.600.8 1.900 3 .6v4l-3 .6-.8 1.900 1.700 2.600-2.800 2.800-2.600-1.700-1.900.8-.6 3h-4l-.6-3-1.900-.8-2.600 1.700-2.800-2.800 1.700-2.600-.8-1.900-3-.6v-4l3-.6.8-1.900-1.700-2.600 2.800-2.800 2.600 1.700 1.900-.8zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z",
  cloche: "M12 2a7 7 0 0 1 7 7v5l2 3v1H3v-1l2-3V9a7 7 0 0 1 7-7zm-3 18h6a3 3 0 0 1-6 0z",
});
const Logo = () => <span className="logo" aria-hidden="true">{[35, 65, 100, 50, 80, 30].map((h, i) => <i key={i} style={{ height: h + "%", animationDelay: i * -0.18 + "s" }} />)}</span>;

// Pochette propre à chaque chanson : image de base et teinte tirées de son identifiant.
const pochette = (id: string) => {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { src: `/p${1 + h % 3}.webp`, style: { filter: `hue-rotate(${(h >>> 3) % 360}deg)` } };
};

// Titre et genre tirés de la demande envoyée à l'IA.
const titreDe = (p: string) => p.replace(/^Chanson dédiée à .+? : .+?son prénom dans le refrain\. /, "").split(". ")[0].slice(0, 40) || "Ma chanson";
const genreDe = (p: string) => p.match(/Genre: ([^.]+)/)?.[1] || "";

// Recadre la photo en carré de 320 px avant l'envoi, puis l'enregistre sur le compte.
async function envoyerPhoto(fichier: File) {
  if (!fichier.type.startsWith("image/") || fichier.size > 10e6) throw new Error("Choisissez une image de moins de 10 Mo.");
  const img = await createImageBitmap(fichier), c = Math.min(img.width, img.height), toile = document.createElement("canvas");
  toile.width = toile.height = 320;
  toile.getContext("2d")!.drawImage(img, (img.width - c) / 2, (img.height - c) / 2, c, c, 0, 0, 320, 320);
  const blob = await new Promise<Blob>((ok, non) => toile.toBlob(b => b ? ok(b) : non(new Error("Image illisible.")), "image/jpeg", 0.85));
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Reconnectez-vous.");
  const chemin = data.user.id + "/photo.jpg";
  const { error } = await sb.storage.from("avatars").upload(chemin, blob, { upsert: true, contentType: "image/jpeg" });
  if (error) throw new Error("Photo non envoyée : " + error.message);
  const url = sb.storage.from("avatars").getPublicUrl(chemin).data.publicUrl + "?v=" + Date.now();
  const maj = await sb.auth.updateUser({ data: { avatar: url } });
  if (maj.error) throw new Error("Photo non enregistrée.");
  return url;
}

function Photo({ url, fin }: { url?: string; fin: (note: string, url?: string) => void }) {
  const [envoi, setEnvoi] = useState(false);
  return <label className="photo">
    {url ? <img src={url} alt="Ma photo de profil" /> : <Icon n="params" />}
    <b aria-hidden="true">+</b>
    <span>{envoi ? "Envoi…" : url ? "Changer la photo" : "Ajouter une photo de profil"}</span>
    <input type="file" accept="image/*" disabled={envoi} onChange={async e => {
      const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
      setEnvoi(true);
      try { fin("Photo mise à jour.", await envoyerPhoto(f)); } catch (err: any) { fin(err.message); }
      setEnvoi(false);
    }} />
  </label>;
}

const Icon = ({ n }: { n: string }) => <svg className={"ic ic-" + n} viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} /></svg>;
const Roue = () => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="7" strokeWidth="3.500" /><circle cx="12" cy="12" r="10" strokeWidth="3" strokeDasharray="3.500 4.350" /></svg>;
const Onde = () => <div className="wave" aria-hidden="true">{Array.from({ length: 56 }, (_, n) => <i key={n} style={{ height: 12 + Math.abs(Math.sin(n * 0.7) * Math.cos(n * 0.23)) * 88 + "%" }} />)}</div>;

import Affiliation from "./affiliation";
import { Offrir, PageCadeau } from "./cadeau";

let pack = 1000;
const EVENEMENTS: Record<string, string> = {
  "Anniversaire": "Chanson joyeuse pour souhaiter un bon anniversaire, santé et bonheur",
  "Mariage": "Chanson de mariage pleine d'amour, de vœux et de bénédictions pour les mariés",
  "Baptême": "Chanson de baptême qui souhaite la bienvenue au bébé et félicite la famille",
  "Joyeux Nouvel An": "Chanson festive de bonne année avec des vœux de paix, santé et réussite",
  "Pensée du jour": "Chanson courte et positive avec une pensée inspirante pour bien commencer la journée",
  "Fête": "Chanson de fête chaleureuse avec des vœux de joie et de partage",
  "Félicitations": "Chanson pour féliciter une réussite et encourager pour la suite",
};
const dedicace = (nom?: string) => nom?.trim() ? `Chanson dédiée à ${nom.trim()} : chante pour cette personne et répète son prénom dans le refrain. ` : "";

function Profil({ email, credits, sons, go }: { email: string | null; credits: number; sons: number; go: (v: string) => void }) {
  const [p, setP] = useState<any>(null), [note, setNote] = useState("");
  useEffect(() => { sb.auth.getUser().then(({ data }) => setP(data.user?.user_metadata || {})); }, []);

  async function enregistrer(e: any) {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ data: Object.fromEntries(new FormData(e.currentTarget)) });
    setNote(error ? "Profil non enregistré. Réessayez." : "Profil enregistré.");
  }
  async function securiser(e: any) {
    e.preventDefault();
    const form = e.currentTarget;
    const { error } = await sb.auth.updateUser({ password: String(new FormData(form).get("password")) });
    if (!error) form.reset();
    setNote(error ? "Mot de passe non modifié : " + error.message : "Mot de passe modifié.");
  }
  if (!p) return <p className="notice">Chargement…</p>;
  const champ = (name: string, label: string, type = "text") => <label>{label}<input name={name} type={type} defaultValue={p[name] || ""} maxLength={80} /></label>;

  return <div className="profil">
    <h2>Mon profil</h2>
    <div className="panel" style={{ textAlign: "center" }}>
      <Photo url={p.avatar} fin={(n, url) => { setNote(n); if (url) setP({ ...p, avatar: url }); }} />
      <p className="notice" role="status">{note}</p>
      <strong>{p.nom || "Ajoutez votre nom"}</strong>
      <p className="muted">{email}</p>
      <p>{credits} crédits · {sons} chanson(s)</p>
    </div>
    <details className="panel">
      <summary>Informations personnelles</summary>
      <form onSubmit={enregistrer}>
      {champ("nom", "Nom complet")}{champ("telephone", "Téléphone", "tel")}{champ("ville", "Ville")}
      <button className="primary wide">Enregistrer</button>
    </form>
    </details>
    <details className="panel" open>
      <summary>Mon activité</summary>
      <div className="menu">
      <button className="ghost" onClick={() => go("sons")}>🎵 Mes sons</button>
      <button className="ghost" onClick={() => go("artiste")}>🎙️ Ma voix d’artiste</button>
      <button className="ghost" onClick={() => go("credits")}>💳 Recharger mes crédits</button>
    </div>
    </details>
    <details className="panel">
      <summary>Sécurité</summary>
      <form onSubmit={securiser}>
      <label>Nouveau mot de passe<input name="password" type="password" minLength={6} autoComplete="new-password" required /></label>
      <button className="ghost">Changer le mot de passe</button>
    </form>
    </details>
    <p className="notice">{note}</p>
    <details className="panel">
      <summary>Aide et application</summary>
      <div className="menu">
      <a className="ghost" href={WHATSAPP} target="_blank" rel="noopener noreferrer">💬 Aide WhatsApp</a>
      <a className="ghost" href={APK}>⬇ Télécharger l’APK</a>
      <button className="ghost" onClick={() => sb.auth.signOut()}>Déconnexion</button>
    </div>
    </details>
  </div>;
}

export default function Page() {
  const [cadeau, setCadeau] = useState<string | null>(null);
  useEffect(() => { setCadeau(new URLSearchParams(location.search).get("cadeau")); }, []);
  return cadeau ? <PageCadeau id={cadeau} sb={sb} /> : <Studio />;
}

function Studio() {
  const [voix, setVoix] = useState("");
  const [accord, setAccord] = useState(false);
  const [artiste, setArtiste] = useState<Voix | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  const keep = async (b: Blob) => {
    try { setVoix(await toWav(b)); setMsg("Voix enregistrée."); }
    catch (e: any) { setVoix(""); setMsg(e.message || "Audio illisible."); }
  };
  async function record() {
    if (recording) return rec.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } });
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
  const [view, setView] = useState("accueil");
  const go = (v: string) => {
    if (v !== view) { window.history.pushState({ v }, ""); setView(v); setMsg(""); }
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const retour = (e: PopStateEvent) => setView(e.state?.v || "accueil");
    window.addEventListener("popstate", retour);
    return () => window.removeEventListener("popstate", retour);
  }, []);
  const [email, setEmail] = useState<string | null>(null);
  // Affiliation : on garde le premier lien reçu pendant 30 jours.
  useEffect(() => {
    try {
      const code = new URLSearchParams(location.search).get("ref");
      const garde = JSON.parse(localStorage.getItem("ref") || "null");
      if (code && (!garde || Date.now() - garde.t > 30 * 864e5)) localStorage.setItem("ref", JSON.stringify({ code, t: Date.now() }));
      if (code && !sessionStorage.getItem("clic")) { sessionStorage.setItem("clic", "1"); sb.rpc("affi_clic", { p_code: code }).then(() => {}); }
    } catch { /* stockage indisponible */ }
  }, []);
  useEffect(() => {
    try {
      const garde = JSON.parse(localStorage.getItem("ref") || "null");
      if (email && garde && Date.now() - garde.t < 30 * 864e5) sb.rpc("affi_lier", { p_code: garde.code }).then(() => {});
    } catch { /* stockage indisponible */ }
  }, [email]);
  const [meta, setMeta] = useState<any>({});
  const [durees, setDurees] = useState<Record<string, string>>({});
  const [vus, setVus] = useState<string[]>([]);
  useEffect(() => { try { setVus(JSON.parse(localStorage.getItem("vus") || "[]")); } catch { /* stockage indisponible */ } }, []);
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
    setBusy(true); setMsg("");
    try {
      const d = await api({ action: "pay", pack });
      setMsg("Ouverture de la page de paiement…");
      setWaiting(true);
      window.location.href = d.url;
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  const load = async () => {
    const { data } = await sb.from("music_generations").select("task_id,prompt,status,song_url").order("created_at", { ascending: false }).limit(30);
    setSongs((data as Song[]) || []);
  };
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((ev, s) => { if (ev === "PASSWORD_RECOVERY") setRecovery(true); setEmail(s?.user.email ?? null); setMeta(s?.user.user_metadata || {}); });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (email) load(); else { setSongs([]); setCurrent(null); setView("accueil"); setCredits(0); setOffert(false); player.current?.pause(); } }, [email]);
  useEffect(() => {
    const pending = songs.filter(s => s.task_id && !["SUCCESS", "FAILURE"].includes(s.status));
    if (!pending.length) return;
    const t = setTimeout(async () => {
      for (const s of pending) await api({ task_id: s.task_id }).catch(e => setMsg(e.message));
      load();
    }, 12000);
    return () => clearTimeout(t);
  }, [songs]);

  useEffect(() => {
    if (lienErreur) setMsg("Ce lien est invalide ou a expiré.");
    else if (lienConfirmation) setMsg("✅ Inscription confirmée. Bienvenue sur TubeTop !");
  }, []);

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
  // Traduit les erreurs de Supabase en messages clairs.
  const erreurAuth = (error: any) => {
    const m = String(error?.message || "");
    if (m === "{}" || Number(error?.status) >= 500 || /sending .*email/i.test(m))
      return `Le serveur n'a pas pu terminer la demande, probablement à cause de l'envoi de l'e-mail (code ${error?.status || "inconnu"}). Réessayez plus tard.`;
    if (/rate limit|security purposes/i.test(m)) return "Trop d'essais. Patientez quelques minutes.";
    if (/not confirmed/i.test(m)) return "Confirmez d'abord votre inscription avec le lien reçu par e-mail.";
    if (/invalid login/i.test(m)) return "E-mail ou mot de passe incorrect.";
    if (/already registered/i.test(m)) return "Cet e-mail a déjà un compte. Utilisez Connexion.";
    if (/password/i.test(m)) return "Mot de passe refusé. Choisissez-en un plus long et plus complexe.";
    return "Impossible pour le moment : " + m;
  };
  async function auth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as { email: string; password: string };
    setBusy(true); setMsg("Patientez…");
    try {
      if (mode === "login") {
        const { error } = await sb.auth.signInWithPassword(f);
        setMsg(error ? erreurAuth(error) : "");
      } else {
        const { data, error } = await sb.auth.signUp({ ...f, options: { emailRedirectTo: window.location.origin + "/" } });
        if (error) setMsg(erreurAuth(error));
        else if (data.session) setMsg("");
        else if (data.user?.identities?.length === 0) setMsg("Cet e-mail a peut-être déjà un compte. Utilisez Connexion ou « Mot de passe oublié ».");
        else setMsg(`📩 Confirmez votre inscription : ouvrez l'e-mail envoyé à ${f.email} et touchez le lien. Regardez aussi les spams.`);
      }
    } catch (err: any) { setMsg(erreurAuth(err)); }
    setBusy(false);
  }
  async function generate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const court = !!f.evenement;
    if (court) { f.titre = f.titre.trim() || f.evenement; f.prompt = `${EVENEMENTS[f.evenement]}. ${f.prompt}`; }
    if (!f.prompt.trim() && !f.lyrics.trim()) return setMsg("Décrivez la chanson ou ajoutez des paroles.");
    if (recording) return setMsg("Arrêtez d'abord l'enregistrement.");
    if (!artiste && voix && !f.instrumental && !accord) return setMsg("Cochez la case d'accord pour la voix.");
    const noms = (f.destinataire || "").split(",").map(n => n.trim()).filter(Boolean);
    if (noms.length > 5) return setMsg("5 prénoms au maximum à la fois.");
    if (noms.length > 1 && f.lyrics.trim()) return setMsg("Pour plusieurs prénoms, laissez les paroles vides : l’IA les écrit pour chacun.");
    setBusy(true); setMsg("");
    let lancees = 0;
    try {
      for (const nom of noms.length ? noms : [""]) {
      await api({
        ...(f.instrumental ? {} : artiste ? { artiste: artiste.id, tarif: artiste.tarif } : voix ? { voix, accord } : {}),
        prompt: `${dedicace(nom)}${f.titre}. ${f.prompt}. Genre: ${f.style}. Langue chantée: ${f.lang}. ${f.voice}.`,
        lyrics: f.lyrics, instrumental: !!f.instrumental, court,
      });
      lancees++;
      }
      setMsg("Composition en cours…");
      await load();
      await wallet();
    } catch (err: any) {
      setMsg(lancees ? `${lancees} chanson(s) lancée(s) sur ${noms.length}. ${err.message}` : err.message);
      if (lancees) { await load(); await wallet(); }
    }
    setBusy(false);
  }
  async function write(form: HTMLFormElement) {
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!f.titre.trim() || !f.prompt.trim()) return setMsg("Donnez un titre et expliquez votre chanson.");
    setBusy(true); setMsg("TubeTop IA écrit…");
    try {
      const d = await api({ ...f, prompt: dedicace(f.destinataire) + f.prompt }, "paroles");
      (form.elements.namedItem("lyrics") as HTMLTextAreaElement).value = d.lyrics;
      setMsg("Relisez, corrigez, puis validez.");
    } catch (err: any) { setMsg(err.message); }
    setBusy(false);
  }
  const options = (name: string, label: string, list: string) =>
    <label>{label}<select name={name}>{list.split(",").map(o => <option key={o}>{o}</option>)}</select></label>;

  const connecte = !!email && !recovery;
  const derniere = songs[0];
  const etat = (s: Song) => s.status === "SUCCESS" ? "Prête" : s.status === "FAILURE" ? "Échec, crédit rendu" : "Composition en cours";
  const solde = credits.toLocaleString("fr-FR");
  const tuile = (v: string, icone: string, titre: string) =>
    <button className={"tile t-" + icone} onClick={() => go(v)}><Icon n={icone} /><strong>{titre}</strong></button>;
  const nouvelles = songs.filter(s => s.status === "SUCCESS" && !vus.includes(s.task_id));
  const ouvrirAlertes = () => {
    go("alertes");
    const ids = songs.filter(s => s.status === "SUCCESS").map(s => s.task_id);
    setVus(ids); try { localStorage.setItem("vus", JSON.stringify(ids)); } catch { /* stockage indisponible */ }
  };

  return <main className={connecte ? "app" : ""}>
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <linearGradient id="neon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d34bff" /><stop offset="1" stopColor="#4a3cff" /></linearGradient>
      <linearGradient id="or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe45c" /><stop offset="1" stopColor="#f29d0b" /></linearGradient>
    </svg>
    <header><span className="brand"><Logo /><span><span className="nom">Tube<em>Top</em></span><small>Studio Musical IA</small></span></span>
      {connecte && <div className="actions">
        <button className="cloche" onClick={ouvrirAlertes} aria-label={"Notifications : " + nouvelles.length}><Icon n="cloche" />{nouvelles.length > 0 && <b>{nouvelles.length}</b>}</button>
        <button className="avatar" onClick={() => go("params")} aria-label="Mon profil">{meta.avatar ? <img src={meta.avatar} alt="" /> : <Icon n="params" />}</button>
      </div>}</header>
    {!connecte && <div className="deck">
      <Onde />
      <button className={"orb" + (busy ? " busy" : "")} onClick={() => document.getElementById("creer")?.scrollIntoView()}><span>✦</span>Créer</button>
      <h1>Votre idée devient une chanson</h1>
      <a className="primary apk" href={APK}>⬇ Télécharger l’APK</a>
    </div>}
    {recovery && email ? <form className="panel auth" onSubmit={nouveauMotDePasse}>
      <label>Nouveau mot de passe<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
      <button className="primary wide">Enregistrer</button><p className="notice">{msg}</p>
    </form> : !email ? <form id="creer" className="panel auth" onSubmit={auth}>
      <div className="tabs">{[["login", "Connexion"], ["register", "Créer un compte"]].map(([m, l]) =>
        <button type="button" key={m} className={"tab" + (mode === m ? " active" : "")} onClick={() => setMode(m)}>{l}</button>)}</div>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" minLength={8} required /></label>
      <button className="primary wide" disabled={busy}>{busy ? "Patientez…" : mode === "login" ? "Se connecter →" : "S’inscrire →"}</button>
      {mode === "login" && <button type="button" className="ghost" disabled={busy} onClick={e => oublie(e.currentTarget.form!)}>Mot de passe oublié ?</button>}<p className="notice">{msg}</p>
    </form> : <section className="studio">
      {view === "accueil" && <div className="home">
        <div className="hero-card">
          <div className="egal" aria-hidden="true">{Array.from({ length: 40 }, (_, n) => <i key={n} style={{ height: 18 + Math.abs(Math.sin(n * 0.55) * Math.cos(n * 0.19)) * 62 + (n > 33 ? 20 : 0) + "%", animationDelay: n * -0.13 + "s" }} />)}</div>
          <img className="casque" src="/casque.webp" alt="" />
          <h1>Bonjour, {meta.nom || email?.split("@")[0]} <span>👋</span></h1>
          <p>Créez, chantez et partagez vos musiques avec l’IA</p>
          <button className="bourse" onClick={() => go("credits")}><Icon n="pieces" /><span>Mes crédits<strong>{solde}</strong></span><b>+</b></button>
        </div>
        <button className="create" onClick={() => go("creer")}><Icon n="sons" /><span><strong>Créer ma musique</strong><small>{offert ? "🎁 1 chanson offerte" : "Générez une chanson avec l’IA"}</small></span><b>›</b></button>
        <div className="tiles">
          {tuile("sons", "sons", "Mes sons")}
          {tuile("credits", "wallet", "Crédits")}
          {tuile("voix", "micro", "Voix d’artistes")}
          {tuile("affiliation", "gens", "Affiliation")}
          {tuile("stats", "stats", "Statistiques")}
          {tuile("cadeaux", "cadeau", "Cadeaux")}
          {tuile("artiste", "couronne", "Espace Artiste")}
          {tuile("params", "roue", "Paramètres")}
        </div>
        <div className="titre"><h2>Mes dernières créations</h2><button onClick={() => go("sons")}>Voir tout ›</button></div>
        {songs.length === 0 && <button className="row vide" onClick={() => go("creer")}>Aucune chanson. Créez la première ›</button>}
        {songs.slice(0, 3).map(s => <div className={"row" + (current?.task_id === s.task_id && playing ? " joue" : "")} key={s.task_id}>
          <img {...pochette(s.task_id)} alt="" />
          <span className="infos"><strong>{titreDe(s.prompt)}</strong><small>{[durees[s.task_id] && "◷ " + durees[s.task_id], genreDe(s.prompt)].filter(Boolean).join("  •  ")}</small></span>
          <span className={"etat " + s.status}>{s.status === "SUCCESS" ? "✓ Réussi" : s.status === "FAILURE" ? "✕ Échec" : "En cours"}</span>
          <button className="lire" disabled={!s.song_url} onClick={() => current?.task_id === s.task_id ? toggle() : play(s)} aria-label="Écouter">{current?.task_id === s.task_id && playing ? "❚❚" : "▶"}</button>
          <button className="plus" onClick={() => go("sons")} aria-label="Plus d’options">⋮</button>
          {s.song_url && <audio preload="metadata" src={s.song_url} onLoadedMetadata={e => { const d = Math.round(e.currentTarget.duration); if (isFinite(d)) setDurees(x => ({ ...x, [s.task_id]: Math.floor(d / 60) + ":" + String(d % 60).padStart(2, "0") })); }} />}
        </div>)}
        <p className="notice">{msg}</p>
      </div>}
      {view === "alertes" && <div>
        <h2>Notifications</h2>
        {songs.length === 0 && <p>Vos chansons prêtes apparaîtront ici.</p>}
        {songs.slice(0, 10).map(s => <button className="panel alerte" key={s.task_id} onClick={() => go("sons")}><strong>{titreDe(s.prompt)}</strong><small>{etat(s)}</small></button>)}
      </div>}
      <form className="panel" hidden={view !== "credits"} onSubmit={pay}>
        <p><strong>Crédits : {credits} chanson(s)</strong></p>
        {offert && <p>🎁 1 chanson offerte disponible (sans votre voix, 5 offertes par jour).</p>}
        <p>Paiement sécurisé (Mobile Money ou carte).</p>
        {[[1000, 3], [2500, 8], [5000, 17], [10000, 36]].map(([prix, n]) =>
          <button key={prix} className="primary wide" disabled={busy} onClick={() => { pack = prix; }}>{prix.toLocaleString("fr-FR")} FCFA · {n} chansons</button>)}
        <p className="notice">{msg}</p>
        {waiting && <button type="button" className="ghost" onClick={wallet}>Vérifier mon paiement</button>}
      </form>
      <form className="panel" hidden={view !== "creer"} onSubmit={generate}>
        <label>Événement (chanson automatique d’environ 45 secondes)
          <select name="evenement"><option value="">Aucun : chanson complète</option>{Object.keys(EVENEMENTS).map(n => <option key={n}>{n}</option>)}</select></label>
        <label>Titre<input name="titre" maxLength={80} /></label>
        <label>Chanson pour (prénom). Plusieurs : séparez par des virgules, 5 au maximum, une chanson payante chacun<input name="destinataire" maxLength={200} placeholder="Awa, Moussa, Fanta" /></label>
        <label>Expliquez votre chanson<textarea name="prompt" rows={3} /></label>
        <div className="two">{options("style", "Style", "Afrobeat,Mandingue,Rap,R&B,Gospel,Reggae,Pop,Amapiano,Acoustique")}
          {options("lang", "Langue", "Français,Bambara,Anglais,Arabe,Soninké,Peul,Songhaï,Wolof")}</div>
        <label>Ce que vous voulez optimiser<input name="optimiser" maxLength={200} placeholder="Refrain, rimes, émotion, noms…" /></label>
        <button type="button" className="ghost" disabled={busy} onClick={e => write(e.currentTarget.form!)}>✦ Générer avec TubeTop IA</button>
        <label>Paroles (modifiables)<textarea name="lyrics" rows={10} maxLength={4000} /></label>
        {options("voice", "Voix", "Voix au choix de l’IA,Voix masculine,Voix féminine")}
        {artiste && <div className="panel"><p>Voix de <strong>{artiste.nom}</strong> : {artiste.tarif} crédits (avec votre propre voix : 1 crédit seulement)</p><button type="button" className="ghost" onClick={() => setArtiste(null)}>Retirer cette voix</button></div>}
        <button type="button" className="ghost" onClick={() => go("voix")}>{artiste ? "🎙️ Changer de voix d’artiste" : "🎙️ Choisir la voix d’un artiste"}</button>
        <fieldset className="voice" hidden={!!artiste}>
          <legend>🎤 Chanter avec ma voix (2 crédits)</legend>
          <button type="button" className="ghost" onClick={record}>{recording ? "■ Arrêter" : voix ? "Réenregistrer" : "● Enregistrer ma voix"}</button>
          <label>Ou choisir un fichier audio<input type="file" accept="audio/*" onChange={e => { const x = e.target.files?.[0]; if (x) keep(x); }} /></label>
          {voix && <>
            <label className="check"><input type="checkbox" checked={accord} onChange={e => setAccord(e.target.checked)} /> C’est ma voix, ou j’ai l’accord de la personne</label>
            <button type="button" className="ghost" onClick={() => { setVoix(""); setAccord(false); }}>Retirer la voix</button>
          </>}
          <small>L’enregistrement est envoyé à notre prestataire de création musicale.</small>
        </fieldset>
        <label className="check"><input type="checkbox" name="instrumental" /> Instrumental</label>
        <button className="primary wide" disabled={busy}>{busy ? "Envoi…" : "✓ Valider et générer la musique"}</button>
        <p className="notice">{msg}</p>
      </form>
      {view === "sons" && <div>
        <h2>Mes créations</h2>
        <p className="notice">Téléchargez vos chansons : les liens expirent au bout de 7 jours.</p>
      <div className="history">{songs.length === 0 && <p>Aucune chanson. Touchez « Créer » pour composer la première.</p>}
        {songs.map(s => <div className="history-item" key={s.task_id}>
          <button className="art" disabled={!s.song_url} onClick={() => play(s)} aria-label="Écouter"><img {...pochette(s.task_id || s.prompt)} alt="" /><span>{s.song_url ? "▶" : "…"}</span></button>
          <div><strong>{s.prompt.slice(0, 60)}</strong><small>{s.status === "SUCCESS" ? "Prête" : s.status === "FAILURE" ? "Échec, crédit rendu" : "Composition en cours"}</small></div>
          {s.song_url && <a href={s.song_url} target="_blank" rel="noreferrer" aria-label="Télécharger">↓</a>}
          {s.status === "SUCCESS" && <Offrir api={api} task={s.task_id} pour={s.prompt.match(/^Chanson dédiée à (.+?) :/)?.[1]} />}
        </div>)}</div>
        <p className="notice">{msg}</p>
      </div>}
      {view === "cadeaux" && <div>
        <h2>Cadeaux</h2>
        <p className="muted">Choisissez une chanson prête et offrez-la à un proche.</p>
        {!songs.some(s => s.status === "SUCCESS") && <button className="primary wide" onClick={() => go("creer")}>Créer une chanson à offrir</button>}
        {songs.filter(s => s.status === "SUCCESS").map(s => <div className="panel" key={s.task_id}>
          <strong>{titreDe(s.prompt)}</strong>
          <Offrir api={api} task={s.task_id} pour={s.prompt.match(/^Chanson dédiée à (.+?) :/)?.[1]} />
        </div>)}
      </div>}
      {(view === "voix" || view === "artiste") && <Voices key={view} espace={view === "artiste"} api={api} choisir={v => { setArtiste(v); go("creer"); }} />}
      {view === "affiliation" && <Affiliation sb={sb} />}
      {view === "stats" && <div>
        <h2>Statistiques</h2>
        <div className="stats">{[["Chansons", songs.length], ["Prêtes", ready(songs).length],
          ["En cours", songs.filter(s => !["SUCCESS", "FAILURE"].includes(s.status)).length],
          ["Échecs", songs.filter(s => s.status === "FAILURE").length]].map(([l, n]) => <div className="panel" key={l}><strong>{n}</strong><small>{l}</small></div>)}</div>
        <p className="muted">Calculé sur vos 30 dernières créations.</p>
      </div>}
      {view === "params" && <Profil email={email} credits={credits} sons={songs.length} go={go} />}
    </section>}
    <audio ref={player} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => step(1)} />
    {connecte && <div className="bottom">
      {current && <div className="mini">
        <img className="art" {...pochette(current.task_id)} alt="" />
        <strong>{current.prompt.slice(0, 40)}</strong>
        <button onClick={() => step(-1)} aria-label="Précédente">⏮</button>
        <button className="play" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"}>{playing ? "❚❚" : "▶"}</button>
        <button onClick={() => step(1)} aria-label="Suivante">⏭</button>
      </div>}
      <nav className="tabbar">{[["accueil", "Accueil"], ["creer", "Créer"], ["sons", "Mes sons"], ["credits", "Crédits"]].map(([id, l]) =>
        <button key={id} className={view === id ? "on" : ""} onClick={() => go(id)}><Icon n={id === "credits" ? "wallet" : id} />{l}</button>)}</nav>
    </div>}
    {!connecte && <a className="wa" href={WHATSAPP} target="_blank" rel="noopener noreferrer"><span aria-hidden="true">💬</span> Aide WhatsApp</a>}
    {(!connecte || view === "params") && <footer>© TubeTop{view === "params" && <> · Musique générée avec <a href="https://treblo.com" target="_blank" rel="noreferrer">Treblo</a></>}</footer>}
  </main>;
}
