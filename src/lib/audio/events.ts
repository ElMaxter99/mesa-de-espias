// Qué suena cuando cambia la sala. Función pura (sin audio): compara la vista anterior con la nueva.
// Nada suena en la primera vista (prev = null). El sonido nunca aporta información exclusiva: todo sigue escrito en pantalla.
import type { Team } from "@/lib/rules/types";
import type { RoomView } from "@/lib/server/service";

export type SoundName =
  | "click" | "join" | "leave" | "start" | "clue" | "good" | "neutral" | "enemy" | "assassin"
  | "pass" | "undo" | "tick" | "tickUrgent" | "win" | "lose" | "turn";
export type MusicScene = "lobby" | "play" | "tense" | "over" | null;

/** Lo mínimo de la vista de la sala que importa al sonido (válido para clásico y cooperativo). */
export interface AudioView {
  phase: "lobby" | "playing" | "over";
  players: number;
  turn: Team | null;
  clueWord: string | null;
  /** Cartas ya reveladas / encontradas. */
  revealed: number;
  /** De ellas, las de cada tipo en absoluto: rojas, azules, neutrales y asesino (en cooperativo: r = agentes encontrados). */
  revealedByKey?: { r: number; b: number; neutral: number; assassin: number };
  /** Segundos que quedan del turno (null = sin reloj). */
  secondsLeft: number | null;
  /** Ganador (clásico) o true/false (cooperativo); null si no ha terminado. */
  won: boolean | null;
}

export function soundsFor(prev: AudioView | null, next: AudioView): SoundName[] {
  if (!prev) return [];
  const out: SoundName[] = [];
  if (next.players > prev.players) out.push("join");
  else if (next.players < prev.players) out.push("leave");
  if (prev.phase !== "playing" && next.phase === "playing") out.push("start");
  if (next.phase === "over" && prev.phase !== "over") {
    out.push(next.won === false ? "lose" : next.revealedByKey && next.revealedByKey.assassin > (prev.revealedByKey?.assassin ?? 0) ? "assassin" : "win");
    return out;
  }
  if (next.phase !== "playing") return out;
  if (next.clueWord && next.clueWord !== prev.clueWord) out.push("clue");
  if (next.revealed > prev.revealed && next.revealedByKey && prev.revealedByKey) {
    const a = next.revealedByKey, b = prev.revealedByKey;
    const mine = prev.turn ?? "r", other = mine === "r" ? "b" : "r"; // la carta se destapó durante el turno anterior
    if (a.assassin > b.assassin) out.push("assassin");
    else if (a[other] > b[other]) out.push("enemy");
    else if (a.neutral > b.neutral) out.push("neutral");
    else if (a[mine] > b[mine]) out.push("good");
  } else if (next.revealed > prev.revealed) out.push("good");
  if (next.revealed <= prev.revealed && next.turn && prev.turn && next.turn !== prev.turn) out.push("turn");
  const s = next.secondsLeft;
  if (s !== null && s !== prev.secondsLeft && s > 0 && s <= 10) out.push(s <= 3 ? "tickUrgent" : "tick");
  return out;
}

/** Escena de música según la fase. Solo la tele tiene música. */
export function sceneFor(v: AudioView): MusicScene {
  if (v.phase === "lobby") return "lobby";
  if (v.phase === "over") return "over";
  return v.secondsLeft !== null && v.secondsLeft > 0 && v.secondsLeft <= 10 ? "tense" : "play";
}

/** Reduce la vista de la sala (clásica o cooperativa) a lo que importa al sonido. */
export function toAudioView(v: RoomView, secondsLeft: number | null): AudioView {
  const c = v.coop;
  if (c) {
    const found = c.cards.filter((x) => x.done === "g").length;
    const dead = c.cards.filter((x) => x.done === "k").length;
    const neutral = c.cards.reduce((n, x) => n + x.neutral.length, 0);
    return { phase: c.phase, players: v.players.length, turn: "r", clueWord: c.clue?.word ?? null, revealed: found + dead + neutral, revealedByKey: { r: found, b: 0, neutral, assassin: dead }, secondsLeft, won: c.over ? c.over.win : null };
  }
  const g = v.game;
  const rev = g.cards.filter((x) => x.revealed);
  const n = (k: string) => rev.filter((x) => x.key === k).length;
  return { phase: g.phase, players: v.players.length, turn: g.turn, clueWord: g.clue?.word ?? null, revealed: rev.length, revealedByKey: { r: n("r"), b: n("b"), neutral: n("n"), assassin: n("k") }, secondsLeft, won: g.over ? true : null };
}
