"use client";
/**
 * Motor de audio sintetizado con Web Audio: sin archivos de sonido, sin licencias, sin dependencias. Melodías y efectos propios
 * (nada copiado de juegos ni películas). Preferencias locales por dispositivo (localStorage, siempre con try/catch).
 * El navegador bloquea el audio hasta un gesto del usuario: `armed` indica si el contexto ya suena; si no, la interfaz muestra «Activar sonido».
 * Con prefers-reduced-motion no cambia nada (el sonido no es movimiento), pero la música arranca desactivada por defecto.
 */
import type { MusicScene, SoundName } from "./events";

export type AudioRole = "tv" | "mando";
export interface AudioPrefs { enabled: boolean; music: boolean; volume: number }
export interface AudioSnapshot extends AudioPrefs { armed: boolean }

const DEFAULTS: Record<AudioRole, AudioPrefs> = {
  tv: { enabled: true, music: true, volume: 0.7 },
  mando: { enabled: false, music: false, volume: 0.6 }, // en el móvil, silencio salvo que lo active la persona
};

let role: AudioRole = "tv";
let prefs: AudioPrefs = { ...DEFAULTS.tv };
let armed = false;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let fx: GainNode | null = null;
let mus: GainNode | null = null;
let snap: AudioSnapshot = { ...prefs, armed };
const listeners = new Set<() => void>();

function emit() { snap = { ...prefs, armed }; listeners.forEach((l) => l()); }
export const subscribeAudio = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const getAudioSnapshot = (): AudioSnapshot => snap;
const SERVER: AudioSnapshot = { ...DEFAULTS.tv, enabled: false, armed: false };
export const getServerAudioSnapshot = (): AudioSnapshot => SERVER; // referencia fija

const key = () => `me_audio_${role}`;
function load(): AudioPrefs {
  try {
    const raw = window.localStorage.getItem(key());
    if (raw) {
      const p = JSON.parse(raw) as Partial<AudioPrefs>;
      return { enabled: p.enabled ?? DEFAULTS[role].enabled, music: p.music ?? DEFAULTS[role].music, volume: Math.min(1, Math.max(0, p.volume ?? DEFAULTS[role].volume)) };
    }
  } catch { /* sin almacenamiento */ }
  return { ...DEFAULTS[role] };
}
function save() { try { window.localStorage.setItem(key(), JSON.stringify(prefs)); } catch { /* ignorado */ } }

let unlockBound = false;
export function initAudio(r: AudioRole): void {
  role = r;
  prefs = load();
  emit();
  if (typeof window !== "undefined" && !unlockBound) {
    unlockBound = true;
    const unlock = () => { if (prefs.enabled) void arm(); };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
  }
}

function applyVolumes() {
  if (!ctx || !master || !fx || !mus) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(prefs.enabled ? prefs.volume : 0, t, 0.05);
  fx.gain.setTargetAtTime(1, t, 0.05);
  mus.gain.setTargetAtTime(prefs.music ? 0.4 : 0, t, 0.4);
}

/** Crea/reanuda el contexto. Debe llamarse desde un gesto del usuario. */
export async function arm(): Promise<void> {
  if (typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain(); fx = ctx.createGain(); mus = ctx.createGain();
    fx.connect(master); mus.connect(master); master.connect(ctx.destination);
    ctx.addEventListener("statechange", () => { armed = ctx?.state === "running"; emit(); });
  }
  try { await ctx.resume(); } catch { /* bloqueado: se reintenta con el siguiente gesto */ }
  armed = ctx.state === "running";
  applyVolumes();
  emit();
}

export function setPrefs(p: Partial<AudioPrefs>): void {
  prefs = { ...prefs, ...p, volume: Math.min(1, Math.max(0, p.volume ?? prefs.volume)) };
  save();
  if (prefs.enabled) void arm(); else musicStop();
  if (prefs.enabled && prefs.music) resumeMusic(); else musicPause();
  applyVolumes();
  emit();
}

// ---------------------------------------------------------------- síntesis
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
type ToneOpts = { type?: OscillatorType; gain?: number; slideTo?: number; attack?: number };
function tone(out: GainNode, f: number, t: number, dur: number, { type = "triangle", gain = 0.25, slideTo, attack = 0.005 }: ToneOpts = {}) {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.05);
}
let noiseBuf: AudioBuffer | null = null;
function noise(out: GainNode, t: number, dur: number, { gain = 0.2, freq = 1800, q = 0.7, type = "bandpass" as BiquadFilterType } = {}) {
  if (!noiseBuf) {
    noiseBuf = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t); s.stop(t + dur + 0.05);
}

/** Efecto de sonido (solo si el contexto suena y el dispositivo tiene el sonido activado). */
export function play(name: SoundName): void {
  if (!ctx || !fx || !armed || !prefs.enabled) return;
  const t = ctx.currentTime, o = fx;
  switch (name) {
    case "click": tone(o, 900, t, 0.05, { type: "square", gain: 0.07 }); break;
    case "join": tone(o, midi(74), t, 0.12, { type: "sine", gain: 0.2 }); tone(o, midi(81), t + 0.1, 0.25, { type: "sine", gain: 0.22 }); break;
    case "leave": tone(o, midi(67), t, 0.14, { gain: 0.16 }); tone(o, midi(60), t + 0.12, 0.3, { gain: 0.14 }); break;
    // Empieza la misión: arpegio menor ascendente con un toque de «teletipo»
    case "start": [57, 60, 64, 69].forEach((m, i) => tone(o, midi(m), t + i * 0.09, 0.35, { type: "sawtooth", gain: 0.12 })); noise(o, t, 0.25, { gain: 0.08, freq: 5000, q: 1, type: "highpass" }); break;
    // Llega una pista: dos pitidos de radio
    case "clue": tone(o, 1400, t, 0.07, { type: "square", gain: 0.09 }); tone(o, 1900, t + 0.11, 0.1, { type: "square", gain: 0.09 }); break;
    case "good": tone(o, midi(76), t, 0.12, { gain: 0.2 }); tone(o, midi(83), t + 0.09, 0.28, { gain: 0.22 }); break;
    case "neutral": tone(o, midi(64), t, 0.2, { type: "sine", gain: 0.18, slideTo: midi(60) }); break;
    case "enemy": tone(o, midi(60), t, 0.14, { type: "sawtooth", gain: 0.12 }); tone(o, midi(54), t + 0.12, 0.34, { type: "sawtooth", gain: 0.13 }); break;
    // Asesino: golpe grave y disonancia descendente
    case "assassin": tone(o, 140, t, 0.5, { type: "sine", gain: 0.5, slideTo: 40 }); [51, 57, 63].forEach((m) => tone(o, midi(m), t + 0.05, 0.9, { type: "sawtooth", gain: 0.09, slideTo: midi(m - 5) })); break;
    case "pass": tone(o, midi(67), t, 0.1, { type: "triangle", gain: 0.12 }); tone(o, midi(62), t + 0.09, 0.18, { type: "triangle", gain: 0.1 }); break;
    case "undo": tone(o, midi(72), t, 0.08, { gain: 0.1 }); tone(o, midi(65), t + 0.07, 0.14, { gain: 0.1 }); break;
    case "turn": tone(o, midi(69), t, 0.1, { type: "sine", gain: 0.12 }); tone(o, midi(72), t + 0.1, 0.2, { type: "sine", gain: 0.12 }); break;
    case "tick": tone(o, 1100, t, 0.05, { type: "square", gain: 0.09 }); break;
    case "tickUrgent": tone(o, 1500, t, 0.07, { type: "square", gain: 0.15 }); tone(o, 750, t, 0.07, { type: "square", gain: 0.09 }); break;
    case "win": [69, 72, 76, 81].forEach((m, i) => tone(o, midi(m), t + i * 0.12, 0.45, { type: "sawtooth", gain: 0.13 })); [93, 96, 100].forEach((m, i) => tone(o, midi(m), t + 0.55 + i * 0.07, 0.3, { type: "sine", gain: 0.09 })); break;
    case "lose": [64, 62, 60].forEach((m, i) => tone(o, midi(m), t + i * 0.3, 0.3, { type: "sawtooth", gain: 0.11 })); tone(o, midi(57), t + 0.9, 0.9, { type: "sawtooth", gain: 0.12, slideTo: midi(52) }); break;
  }
}

// ---------------------------------------------------------------- música (secuenciador con anticipación, 16 pasos de corchea)
// Tema de espías: modo menor, bajo andante tipo «walking» y melodía escueta. Original (no se parece a ninguna melodía conocida).
const SCENES = {
  lobby: { bpm: 92, bass: [45, 0, 52, 0, 48, 0, 52, 0], lead: [69, 0, 0, 72, 0, 0, 76, 0, 75, 0, 0, 72, 0, 0, 69, 0], kick: false },
  play: { bpm: 112, bass: [45, 45, 52, 45, 43, 43, 50, 43], lead: [69, 0, 72, 0, 76, 0, 75, 76, 69, 0, 72, 0, 67, 0, 0, 0], kick: true },
  tense: { bpm: 150, bass: [45, 45, 46, 45, 45, 45, 46, 51], lead: [81, 0, 81, 84, 0, 84, 88, 0, 81, 0, 81, 84, 0, 88, 84, 0], kick: true },
  over: { bpm: 84, bass: [45, 0, 0, 0, 52, 0, 0, 0], lead: [76, 0, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0], kick: false },
} as const;
let scene: MusicScene = null;
let step = 0, nextTime = 0;
let timer: ReturnType<typeof setInterval> | null = null;

function schedule() {
  if (!ctx || !mus || !scene) return;
  const s = SCENES[scene];
  const dur = 60 / s.bpm / 2;
  while (nextTime < ctx.currentTime + 0.25) {
    const i = step % 16;
    if (s.kick && i % 4 === 0) tone(mus, 110, nextTime, 0.16, { type: "sine", gain: 0.4, slideTo: 45 });
    if (s.kick && i % 2 === 1) noise(mus, nextTime, 0.03, { gain: 0.05, freq: 7000, q: 1, type: "highpass" });
    const b = s.bass[(i >> 1) % s.bass.length]!;
    if (i % 2 === 0 && b) tone(mus, midi(b), nextTime, dur * 1.8, { type: "triangle", gain: 0.3 });
    const l = s.lead[i % s.lead.length]!;
    if (l) tone(mus, midi(l), nextTime, dur * 0.9, { type: "square", gain: 0.045 });
    nextTime += dur; step++;
  }
}
function startTimer() { if (ctx && armed && scene && !timer) { nextTime = ctx.currentTime + 0.05; timer = setInterval(schedule, 80); } }
function musicPause() { if (timer) { clearInterval(timer); timer = null; } }
function musicStop() { scene = null; musicPause(); }

/** Cambia de escena musical (null = silencio). Solo suena si el dispositivo tiene sonido y música activados. */
export function setMusicScene(next: MusicScene): void {
  if (next === scene) return;
  scene = next; step = 0;
  if (!next) return musicPause();
  if (prefs.enabled && prefs.music) { if (timer && ctx) nextTime = ctx.currentTime + 0.05; else startTimer(); }
}
export function resumeMusic(): void { if (prefs.enabled && prefs.music) startTimer(); }
