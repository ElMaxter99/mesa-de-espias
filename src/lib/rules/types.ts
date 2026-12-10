export type Team = "r" | "b";
export type Key = "r" | "b" | "n" | "k";
export type Content = "words" | "images" | "mixed";
export type Size = "5x5" | "4x5" | "4x4";
export type ClueMode = "typed" | "voice";

export interface Config {
  content: Content;
  size: Size;
  pack: string;
  clueMode: ClueMode;
  /** Segundos por turno; 0 = sin reloj. */
  turnSeconds: 0 | 60 | 90 | 120;
  /** Tablero físico: la clave sale de la foto de la carta y las cartas se nombran por posición (A1…). */
  physical?: boolean;
}

export interface Card {
  /** Posición en el tablero. */
  i: number;
  kind: "w" | "p";
  /** Palabra o descripción corta de la imagen. */
  text: string;
  /** Id de la imagen (cartas de imagen): /cartas/<id>.webp. */
  img?: string;
  /** Color real de la carta. Solo los jefes lo reciben sin revelar. */
  key: Key;
  revealed: boolean;
}

export interface Clue {
  word: string;
  /** 99 = ilimitadas. */
  n: number;
}

export interface Snapshot {
  cards: Card[];
  turn: Team;
  clue: Clue | null;
  guesses: number | null;
  over: Over | null;
  turnEnd: number | null;
}

export type Over = { win: Team; why: "all" | "assassin" };

export interface Game {
  phase: "lobby" | "playing" | "over";
  config: Config;
  cards: Card[];
  start: Team;
  turn: Team;
  clue: Clue | null;
  /** Intentos restantes; null = ilimitados o aún sin pista. */
  guesses: number | null;
  over: Over | null;
  /** Fin de turno en ms epoch (reloj absoluto), o null. */
  turnEnd: number | null;
  undo: Snapshot[];
}

export type Action =
  | { type: "start"; seed: number; now: number }
  | { type: "startKey"; key: Key[]; start: Team; now: number }
  | { type: "giveClue"; word: string; n: number; now: number }
  | { type: "reveal"; index: number; now: number }
  | { type: "pass"; now: number }
  | { type: "undo"; now?: number }
  | { type: "tick"; now: number };
