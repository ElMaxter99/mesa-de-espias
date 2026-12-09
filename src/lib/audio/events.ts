// Qué suena cuando cambia la sala. Función pura (sin audio): compara la vista anterior con la nueva.
// Nada suena en la primera vista (prev = null). El sonido nunca aporta información exclusiva: todo sigue escrito en pantalla.
import type { Team } from "@/lib/rules/types";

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
  /** De ellas, las de cada tipo (clásico). */
  revealedByKey?: { own: number; neutral: number; enemy: number; assassin: number };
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
    if (a.assassin > b.assassin) out.push("assassin");
    else if (a.enemy > b.enemy) out.push("enemy");
    else if (a.neutral > b.neutral) out.push("neutral");
    else if (a.own > b.own) out.push("good");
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
