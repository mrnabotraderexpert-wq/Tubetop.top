"use client";
import { useEffect, useRef, useState } from "react";

export type Voix = { id: string; nom: string; presentation: string; langues: string; genres: string; type_voix: string; tarif: number; demo?: string; image?: string; tiktok?: string; youtube?: string };

const b64 = (b: Blob) => new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.readAsDataURL(b); });
function wav(pcm: Float32Array, rate: number) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const txt = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); txt(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); txt(36, "data"); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([v.buffer], { type: "audio/wav" });
}
// Recadre la photo en carré de 400 px (JPEG léger).
async function photo(f: File) {
  const img = await createImageBitmap(f), c = document.createElement("canvas"), m = Math.min(img.width, img.height);
  c.width = c.height = 400;
  c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 400, 400);
  return c.toDataURL("image/jpeg", 0.85);
}
const rond = { width: 88, height: 88, borderRadius: "50%", objectFit: "cover" as const, display: "block", marginBottom: 8 };

// Traitement « studio », gratuit, fait dans le téléphone.
export async function ameliorer(pcm: Float32Array, rate: number) {
  const off = new OfflineAudioContext(1, pcm.length, rate);
  const src = off.createBufferSource(), buf = off.createBuffer(1, pcm.length, rate);
  buf.getChannelData(0).set(pcm); src.buffer = buf;
  const filtre = (type: BiquadFilterType, f: number, gain = 0) => {
    const x = off.createBiquadFilter(); x.type = type; x.frequency.value = f; x.gain.value = gain; return x;
  };
  const comp = off.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
  src.connect(filtre("highpass", 80))      // grondements
    .connect(filtre("peaking", 300, -3))   // effet « boîte »
    .connect(filtre("peaking", 3500, 3))   // clarté de la voix
    .connect(comp).connect(off.destination);
  src.start();
  const out = (await off.startRendering()).getChannelData(0);

  // Baisse le souffle entre les phrases.
  const pas = Math.round(rate / 100), niveaux: number[] = [];
  for (let i = 0; i < out.length; i += pas) {
    const b = out.subarray(i, i + pas);
    niveaux.push(Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length));
  }
  const tri = [...niveaux].sort((a, b) => a - b);
  const seuil = Math.min(tri[Math.floor(tri.length * 0.1)] * 2, tri[Math.floor(tri.length * 0.9)] * 0.15);
  let g = 1, crete = 0;
  for (let i = 0; i < out.length; i++) {
    const but = niveaux[Math.floor(i / pas)] < seuil ? 0.3 : 1;
    g += (but - g) * (but > g ? 0.02 : 0.001); // ouverture rapide, fermeture douce
    out[i] *= g; crete = Math.max(crete, Math.abs(out[i]));
  }
  return crete ? out.map(x => x * 0.9 / crete) : out;
}

// Contrôle qualité, normalisation et extrait de démonstration.
async function traiter(blob: Blob) {
  const ctx = new AudioContext(), src = await ctx.decodeAudioData(await blob.arrayBuffer());
  await ctx.close();
  if (src.duration < 44) throw new Error("Il faut au moins 45 secondes de chant.");
  const rate = 22050, off = new OfflineAudioContext(1, Math.floor(Math.min(src.duration, 45) * rate), rate);
  const n = off.createBufferSource(), filtre = off.createBiquadFilter();
  n.buffer = src; filtre.type = "highpass"; filtre.frequency.value = 70; n.connect(filtre).connect(off.destination); n.start();
  const pcm = (await off.startRendering()).getChannelData(0);
  let peak = 0, satures = 0, silences = 0;
  for (let i = 0; i < pcm.length; i += 2205) {
    let s = 0; const bloc = pcm.subarray(i, i + 2205);
    for (const x of bloc) { const a = Math.abs(x); s += a * a; if (a > peak) peak = a; if (a > 0.99) satures++; }
    if (Math.sqrt(s / bloc.length) < 0.01) silences++;
  }
  if (peak < 0.05) throw new Error("Voix trop faible. Rapprochez le téléphone et recommencez.");
  if (satures > pcm.length / 200) throw new Error("Voix saturée. Éloignez un peu le téléphone et recommencez.");
  if (silences > pcm.length / 2205 * 0.4) throw new Error("Trop de silences. Recommencez en chantant plus continûment.");
  const out = await ameliorer(pcm, rate);
  return { traite: wav(out, rate), demo: wav(out.slice(0, rate * 10), rate), original: blob };
}

export default function Voices({ api, choisir, espace }: { espace?: boolean; api: (b: object, fn?: string) => Promise<any>; choisir: (v: Voix) => void }) {
  const [d, setD] = useState<any>(null), [msg, setMsg] = useState(""), [filtre, setFiltre] = useState("");
  const [audio, setAudio] = useState<Awaited<ReturnType<typeof traiter>> | null>(null), [ecoute, setEcoute] = useState("");
  const [sec, setSec] = useState(0), [busy, setBusy] = useState(false), [image, setImage] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const load = () => api({ action: "list" }, "voix").then(setD).catch(e => setMsg(e.message));
  useEffect(() => { load(); return () => { if (rec.current?.state === "recording") rec.current.stop(); }; }, []);

  async function record() {
    if (rec.current?.state === "recording") return rec.current.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true } });
      const r = new MediaRecorder(stream), parts: Blob[] = [];
      let s = 0; const timer = setInterval(() => { setSec(++s); if (s >= 45 && r.state === "recording") r.stop(); }, 1000);
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = async () => {
        clearInterval(timer); stream.getTracks().forEach(t => t.stop()); setSec(0);
        try { const a = await traiter(new Blob(parts, { type: r.mimeType })); setAudio(a); setEcoute(URL.createObjectURL(a.traite)); setMsg("Écoutez, puis publiez ou recommencez."); }
        catch (e: any) { setMsg(e.message); }
      };
      rec.current = r; setAudio(null); setMsg(""); r.start(); setSec(0);
    } catch { setMsg("Autorisez le micro pour enregistrer."); }
  }
  async function importer(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setAudio(null); setBusy(true); setMsg("Vérification du fichier…");
    try {
      if (f.size > 20e6) throw new Error("Fichier trop lourd (20 Mo maximum).");
      const a = await traiter(f);
      // Le serveur limite l'original à environ 3 Mo : au-delà, on envoie la version traitée.
      setAudio({ ...a, original: f.size > 2.9e6 ? a.traite : f }); setEcoute(URL.createObjectURL(a.traite)); setMsg("Écoutez, puis publiez.");
    } catch (x: any) { setMsg(x.name === "EncodingError" ? "Format audio illisible. Essayez un MP3 ou un WAV." : x.message); }
    setBusy(false);
  }
  async function choisirImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setImage(await photo(f)); setMsg(""); }
    catch { setImage(""); setMsg("Image illisible. Choisissez une photo JPG ou PNG."); }
  }
  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!audio && !d.moi) return setMsg("Enregistrez d'abord votre voix.");
    if (!image && !d.moi?.image) return setMsg("Ajoutez une photo pour votre voix.");
    const img = image ? { image: image.split(",")[1] } : {};
    setBusy(true); setMsg("");
    try {
      await api(audio ? { ...f, ...img, action: "save", accord: f.accord === "on", traite: await b64(audio.traite), demo: await b64(audio.demo), original: await b64(audio.original) }
        : { ...f, ...img, action: "update", actif: f.actif === "on" }, "voix");
      setAudio(null); setImage(""); setMsg("Profil enregistré."); await load();
    } catch (x: any) { setMsg(x.message); }
    setBusy(false);
  }
  async function retirer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try { await api({ ...Object.fromEntries(new FormData(e.currentTarget)), action: "retrait" }, "voix"); setMsg("Retrait demandé."); await load(); }
    catch (x: any) { setMsg(x.message); }
  }
  if (!d) return <p className="notice">{msg || "Chargement…"}</p>;
  const m = d.moi || {};
  const champ = (name: string, label: string) => <label>{label}<input name={name} defaultValue={m[name] || ""} maxLength={name === "presentation" ? 300 : 80} /></label>;
  const liste = (d.voix as Voix[]).filter(v => `${v.nom} ${v.langues} ${v.genres} ${v.type_voix}`.toLowerCase().includes(filtre.toLowerCase()));

  return <div>
    {!espace && <>
    <h2>Voix d’artistes</h2>
    <label>Filtrer par langue, genre ou type de voix<input value={filtre} onChange={e => setFiltre(e.target.value)} /></label>
    {!liste.length && <p>Aucune voix trouvée.</p>}
    {liste.map(v => <div className="panel" key={v.id}>
      {v.image && <img src={v.image} alt={v.nom} style={rond} />}
      <strong>{v.nom}</strong><p className="muted">{[v.langues, v.genres, v.type_voix].filter(Boolean).join(", ")}</p><p>{v.presentation}</p>
      {v.demo && <audio controls controlsList="nodownload" src={v.demo} />}
      {(v.tiktok || v.youtube) && <p>
        {v.tiktok && <a href={v.tiktok} target="_blank" rel="noopener noreferrer">TikTok</a>}{v.tiktok && v.youtube && " · "}
        {v.youtube && <a href={v.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>}
      </p>}
      <button className="primary wide" onClick={() => choisir(v)}>Utiliser cette voix ({v.tarif} crédits)</button>
    </div>)}
    </>}
    {espace && <>
    <h2>{d.moi ? "Espace Artiste" : "Devenir artiste"}</h2>
    <form className="panel" onSubmit={envoyer}>
      {(image || m.image) && <img src={image || m.image} alt="Votre photo" style={rond} />}
      <label>Photo affichée sur votre voix<input type="file" accept="image/*" onChange={choisirImage} /></label>
      {champ("nom", "Nom d’artiste")}{champ("presentation", "Présentation")}{champ("langues", "Langues")}{champ("genres", "Genres musicaux")}{champ("type_voix", "Type de voix")}
      <label>Lien TikTok (facultatif)<input name="tiktok" inputMode="url" defaultValue={m.tiktok || ""} maxLength={200} /></label>
      <label>Lien YouTube (facultatif)<input name="youtube" inputMode="url" defaultValue={m.youtube || ""} maxLength={200} /></label>
      <label>Tarif en crédits (2 à 5)<input name="tarif" type="number" min={2} max={5} defaultValue={m.tarif || 2} /></label>
      {d.moi && <label className="check"><input type="checkbox" name="actif" defaultChecked={m.actif} /> Ma voix est active</label>}
      <button type="button" className="ghost" onClick={record}>{sec ? `■ Arrêter (${sec} / 45 s)` : d.moi ? "● Réenregistrer 45 secondes" : "● Enregistrer 45 secondes"}</button>
      <label>Ou envoyer un fichier audio (voix seule, 45 secondes minimum)<input type="file" accept="audio/*" disabled={busy || !!sec} onChange={importer} /></label>
      {audio && <><audio controls src={ecoute} /><label className="check"><input type="checkbox" name="accord" required /> {d.consentement?.replace("via Treblo", "via son prestataire musical")}</label></>}
      <button className="primary wide" disabled={busy || !!sec}>{busy ? "Envoi…" : audio ? "Publier ma voix" : "Enregistrer les modifications"}</button>
    </form>
    {d.revenus && <form className="panel" onSubmit={retirer}>
      <p><strong>Solde : {d.revenus.solde} FCFA</strong></p><p className="muted">{d.revenus.chansons} chanson(s) générée(s), {d.revenus.gagne} FCFA gagnés</p>
      <label>Montant à retirer<input name="montant" type="number" min={1000} required /></label><label>Numéro Mobile Money<input name="numero" required /></label>
      <button className="ghost">Demander le retrait</button>
      {(d.retraits || []).map((r: any) => <p className="muted" key={r.created_at}>{r.montant} FCFA : {r.statut}</p>)}
    </form>}
    </>}
    <p className="notice">{msg}</p>
  </div>;
}
