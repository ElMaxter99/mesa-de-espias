/**
 * Modo cooperativo (digital). Reglas puras, sin E/S. Diseño: lienzo V-13…V-22.
 * Dos claves (cara A y cara B) sobre las mismas 25 cartas: 9 verdes y 3 asesinos por cara, 15 agentes distintos.
 * La clave de una cara solo la recibe su jefe; la tele nunca (lo filtra el servidor, no este módulo).
 */
import { pickImages } from "./board";
import { IMAGES, getPack } from "./content";
import { rng, shuffle } from "./rng";

export type Face = "A" | "B";
export type CoopKey = "g" | "n" | "k";

export interface CoopConfig {
  /** Turnos para encontrar los 15 agentes. */
  turns: 7 | 9 | 11;
  /** Segundos por turno; 0 = sin reloj. */
  turnSeconds: 0 | 60 | 90 | 120;
  /** Si se acaban los turnos con verdes pendientes: una ronda final sin pistas. */
  suddenDeath: boolean;
  pack: string;
  /** Qué hay en las cartas: palabras, imágenes o mitad y mitad (como en el modo por equipos). */
  content: "words" | "images" | "mixed";
}

export interface CoopCard {
  i: number;
  kind: "w" | "p";
  text: string;
  /** Id de la imagen (cartas de imagen): /cartas/<id>.webp. */
  img?: string;
  keyA: CoopKey;
  keyB: CoopKey;
  /** Verde o asesino ya descubierto: la carta queda tapada para las dos caras. */
  done: "g" | "k" | null;
  /** Caras con las que ya salió neutral (solo cubre esa cara). */
  neutral: Face[];
}

export interface CoopOver {
  win: boolean;
  why: "all" | "assassin" | "turns" | "sudden";
}

export interface CoopGame {
  phase: "lobby" | "playing" | "over";
  config: CoopConfig;
  cards: CoopCard[];
  turnsLeft: number;
  /** Cara del jefe que da la pista este turno. */
  giver: Face;
  clue: { word: string; n: number } | null;
  guesses: number | null;
  suddenDeath: boolean;
  over: CoopOver | null;
  turnEnd: number | null;
}

export type CoopAction =
  | { type: "start"; seed: number; now: number }
  | { type: "giveClue"; word: string; n: number; now: number }
  | { type: "reveal"; index: number; now: number; face?: Face }
  | { type: "pass"; now: number }
  | { type: "tick"; now: number };

export const COOP_TOTAL = 15;
export const COOP_DEFAULT: CoopConfig = { turns: 9, turnSeconds: 90, suddenDeath: true, pack: "cotidiano", content: "words" };

/** Parejas (clave A, clave B) por carta: A y B suman 9 verdes y 3 asesinos cada una, 15 verdes distintos. */
const PAIRS: ReadonlyArray<readonly [CoopKey, CoopKey, number]> = [
  ["g", "g", 3],
  ["g", "n", 5],
  ["g", "k", 1],
  ["n", "g", 5],
  ["k", "g", 1],
  ["k", "n", 1],
  ["n", "k", 1],
  ["k", "k", 1],
  ["n", "n", 7],
];

export function newCoop(config: CoopConfig = COOP_DEFAULT): CoopGame {
  return { phase: "lobby", config, cards: [], turnsLeft: config.turns, giver: "A", clue: null, guesses: null, suddenDeath: false, over: null, turnEnd: null };
}

export function generateCoopBoard(config: CoopConfig, seed: number): CoopCard[] {
  const rand = rng(seed);
  const content = config.content ?? "words";
  const imageCount = content === "images" ? 25 : content === "mixed" ? 12 : 0;
  const wordCount = 25 - imageCount;
  const pack = getPack(config.pack);
  if (wordCount > pack.words.length) throw new Error("ERR:pack_pequeno");
  if (imageCount > IMAGES.length) throw new Error("ERR:pocas_imagenes");
  const items = shuffle(
    [
      ...shuffle(pack.words, rand).slice(0, wordCount).map((text) => ({ kind: "w" as const, text })),
      ...pickImages(rand, imageCount).map((im) => ({ kind: "p" as const, text: im.caption, img: im.id })),
    ],
    rand,
  );
  const pairs = shuffle(PAIRS.flatMap(([a, b, n]) => Array.from({ length: n }, () => [a, b] as const)), rand);
  return items.map((c, i) => ({ i, kind: c.kind, text: c.text, ...("img" in c ? { img: c.img } : {}), keyA: pairs[i][0], keyB: pairs[i][1], done: null, neutral: [] }));
}

const keyOf = (c: CoopCard, f: Face): CoopKey => (f === "A" ? c.keyA : c.keyB);
const other = (f: Face): Face => (f === "A" ? "B" : "A");
export const greensFound = (cards: CoopCard[]) => cards.filter((c) => c.done === "g").length;
const clock = (cfg: CoopConfig, now: number) => (cfg.turnSeconds > 0 ? now + cfg.turnSeconds * 1000 : null);

/** Fin de turno normal: gasta un turno y se cambian los papeles; sin turnos → muerte súbita o derrota. */
function endTurn(g: CoopGame, now: number): CoopGame {
  const turnsLeft = g.turnsLeft - 1;
  if (turnsLeft <= 0) {
    if (g.config.suddenDeath) return { ...g, turnsLeft: 0, clue: null, guesses: null, suddenDeath: true, turnEnd: null };
    return { ...g, turnsLeft: 0, phase: "over", over: { win: false, why: "turns" }, clue: null, guesses: null, turnEnd: null };
  }
  return { ...g, turnsLeft, giver: other(g.giver), clue: null, guesses: null, turnEnd: clock(g.config, now) };
}

const won = (g: CoopGame): CoopGame => ({ ...g, phase: "over", over: { win: true, why: "all" }, clue: null, guesses: null, turnEnd: null });
const lost = (g: CoopGame, why: CoopOver["why"]): CoopGame => ({ ...g, phase: "over", over: { win: false, why }, clue: null, guesses: null, turnEnd: null });

export function reduceCoop(g: CoopGame, a: CoopAction): CoopGame {
  switch (a.type) {
    case "start": {
      if (g.phase === "playing") throw new Error("ERR:ya_empezada");
      return { ...newCoop(g.config), phase: "playing", cards: generateCoopBoard(g.config, a.seed), turnEnd: clock(g.config, a.now) };
    }
    case "giveClue": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      if (g.suddenDeath) throw new Error("ERR:muerte_subita");
      if (g.clue) throw new Error("ERR:ya_hay_pista");
      const word = a.word.trim();
      if (!word || word.length > 40) throw new Error("ERR:pista_invalida");
      if (!Number.isInteger(a.n) || a.n < 0 || a.n > 9) throw new Error("ERR:numero_invalido");
      if (g.cards.some((c) => c.done === null && c.text.toLowerCase() === word.toLowerCase())) throw new Error("ERR:pista_en_tablero");
      return { ...g, clue: { word, n: a.n }, guesses: a.n === 0 ? null : a.n + 1, turnEnd: clock(g.config, a.now) };
    }
    case "reveal": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      const card = g.cards[a.index];
      if (!card) throw new Error("ERR:carta_invalida");
      if (card.done) throw new Error("ERR:ya_revelada");
      // En muerte súbita cada jugador prueba con la clave de su cara; en juego normal, con la del jefe que dio la pista.
      let face: Face;
      if (g.suddenDeath) {
        if (!a.face) throw new Error("ERR:falta_cara");
        face = a.face;
      } else {
        if (!g.clue) throw new Error("ERR:falta_pista");
        face = g.giver;
      }
      if (card.neutral.includes(face)) throw new Error("ERR:ya_revelada");
      const key = keyOf(card, face);
      const upd = (patch: Partial<CoopCard>): CoopCard[] => g.cards.map((c) => (c.i === card.i ? { ...c, ...patch } : c));
      if (key === "k") return lost({ ...g, cards: upd({ done: "k" }) }, g.suddenDeath ? "sudden" : "assassin");
      if (key === "n") {
        const cards = upd({ neutral: [...card.neutral, face] });
        // En muerte súbita cualquier error pierde.
        if (g.suddenDeath) return lost({ ...g, cards }, "sudden");
        return endTurn({ ...g, cards }, a.now);
      }
      const cards = upd({ done: "g" });
      const next: CoopGame = { ...g, cards };
      if (greensFound(cards) >= COOP_TOTAL) return won(next);
      if (g.suddenDeath) return next;
      const left = g.guesses === null ? null : g.guesses - 1;
      if (left !== null && left <= 0) return endTurn({ ...next, guesses: left }, a.now);
      return { ...next, guesses: left };
    }
    case "pass": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      if (g.suddenDeath) throw new Error("ERR:muerte_subita");
      return endTurn(g, a.now);
    }
    case "tick": {
      if (g.phase === "playing" && !g.suddenDeath && g.turnEnd !== null && a.now >= g.turnEnd) return endTurn(g, a.now);
      return g;
    }
  }
}
