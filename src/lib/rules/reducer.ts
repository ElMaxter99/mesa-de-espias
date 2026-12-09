import { generateBoard, remaining } from "./board";
import { LAYOUTS } from "./presets";
import type { Action, Card, Clue, Config, Game, Key, Size, Snapshot, Team } from "./types";

export const DEFAULT_CONFIG: Config = {
  content: "words",
  size: "5x5",
  pack: "cotidiano",
  clueMode: "typed",
  turnSeconds: 90,
};

export const MAX_UNDO = 40;
/** Valor de «n» que significa intentos ilimitados. */
export const UNLIMITED = 99;

export function newGame(config: Config = DEFAULT_CONFIG): Game {
  return {
    phase: "lobby",
    config,
    cards: [],
    start: "r",
    turn: "r",
    clue: null,
    guesses: null,
    over: null,
    turnEnd: null,
    undo: [],
  };
}

const other = (t: Team): Team => (t === "r" ? "b" : "r");

function snapshot(g: Game): Snapshot {
  return {
    cards: g.cards.map((c) => ({ ...c })),
    turn: g.turn,
    clue: g.clue,
    guesses: g.guesses,
    over: g.over,
    turnEnd: g.turnEnd,
  };
}

function push(g: Game): Snapshot[] {
  return [...g.undo, snapshot(g)].slice(-MAX_UNDO);
}

function clock(config: Config, now: number): number | null {
  return config.turnSeconds > 0 ? now + config.turnSeconds * 1000 : null;
}

function endTurn(g: Game, now: number): Game {
  return { ...g, turn: other(g.turn), clue: null, guesses: null, turnEnd: clock(g.config, now) };
}

/** Intentos = N + 1; con 0 o ilimitado no hay tope (mínimo uno). */
export function guessesFor(n: number): number | null {
  if (n === 0 || n >= UNLIMITED) return null;
  return n + 1;
}

/** Nombre de una posición del tablero físico: columna en letras y fila en números (A1 arriba a la izquierda). */
export const positionLabel = (i: number, cols: number) => `${"ABCDE"[i % cols]}${Math.floor(i / cols) + 1}`;

/** Tamaño de tablero y comprobación de recuentos de una clave leída de una carta física; lanza `ERR:clave_invalida`. */
export function checkKey(key: Key[], start: Team): Size {
  const size = (Object.keys(LAYOUTS) as Size[]).find((s) => LAYOUTS[s].rows * LAYOUTS[s].cols === key.length);
  if (!size) throw new Error("ERR:clave_invalida");
  const L = LAYOUTS[size];
  const n = (k: Key) => key.filter((x) => x === k).length;
  const other: Team = start === "r" ? "b" : "r";
  if (n(start) !== L.starter || n(other) !== L.other || n("n") !== L.civil || n("k") !== L.assassin) throw new Error("ERR:clave_invalida");
  return size;
}

/** Reglas del juego en modo digital. Función pura: devuelve el estado nuevo o lanza `ERR:código`. */
export function reduce(g: Game, a: Action): Game {
  switch (a.type) {
    case "start": {
      if (g.phase === "playing") throw new Error("ERR:ya_empezada");
      const { cards, start } = generateBoard(g.config, a.seed);
      return {
        ...g,
        phase: "playing",
        cards,
        start,
        turn: start,
        clue: null,
        guesses: null,
        over: null,
        turnEnd: clock(g.config, a.now),
        undo: [],
      };
    }
    case "startKey": {
      if (g.phase === "playing") throw new Error("ERR:ya_empezada");
      if (!g.config.physical) throw new Error("ERR:no_se_puede");
      const size = checkKey(a.key, a.start);
      const cols = LAYOUTS[size].cols;
      const cards: Card[] = a.key.map((key, i) => ({ i, kind: "w", text: positionLabel(i, cols), key, revealed: false }));
      return {
        ...g,
        config: { ...g.config, size, clueMode: "voice" },
        phase: "playing",
        cards,
        start: a.start,
        turn: a.start,
        clue: null,
        guesses: null,
        over: null,
        turnEnd: clock(g.config, a.now),
        undo: [],
      };
    }
    case "giveClue": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      if (g.config.clueMode !== "typed") throw new Error("ERR:pista_de_voz");
      if (g.clue) throw new Error("ERR:ya_hay_pista");
      const word = a.word.trim();
      if (!word || word.length > 40) throw new Error("ERR:pista_invalida");
      if (!Number.isInteger(a.n) || a.n < 0 || a.n > UNLIMITED) throw new Error("ERR:numero_invalido");
      if (g.cards.some((c) => !c.revealed && c.kind === "w" && c.text.toLowerCase() === word.toLowerCase())) {
        throw new Error("ERR:pista_en_tablero");
      }
      const clue: Clue = { word, n: a.n };
      return { ...g, undo: push(g), clue, guesses: guessesFor(a.n), turnEnd: clock(g.config, a.now) };
    }
    case "reveal": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      if (g.config.clueMode === "typed" && !g.clue) throw new Error("ERR:falta_pista");
      const card = g.cards[a.index];
      if (!card) throw new Error("ERR:carta_invalida");
      if (card.revealed) throw new Error("ERR:ya_revelada");
      const cards: Card[] = g.cards.map((c) => (c.i === a.index ? { ...c, revealed: true } : c));
      const base: Game = { ...g, undo: push(g), cards };
      const mine = g.turn;
      // El asesino: pierde el equipo que lo toca.
      if (card.key === "k") {
        return { ...base, phase: "over", over: { win: other(mine), why: "assassin" }, turnEnd: null };
      }
      // Quien se queda sin agentes gana, aunque los haya revelado el rival.
      for (const t of ["r", "b"] as Team[]) {
        if (remaining(cards, t) === 0) return { ...base, phase: "over", over: { win: t, why: "all" }, turnEnd: null };
      }
      if (card.key !== mine) return endTurn(base, a.now);
      const left = g.guesses === null ? null : g.guesses - 1;
      if (left !== null && left <= 0) return endTurn(base, a.now);
      return { ...base, guesses: left };
    }
    case "pass": {
      if (g.phase !== "playing") throw new Error("ERR:no_en_juego");
      return endTurn({ ...g, undo: push(g) }, a.now);
    }
    case "undo": {
      const prev = g.undo[g.undo.length - 1];
      if (!prev) throw new Error("ERR:nada_que_deshacer");
      const restored: Game = { ...g, ...prev, cards: prev.cards, phase: "playing", undo: g.undo.slice(0, -1) };
      // El reloj guardado puede haber vencido: se recomienza el turno con la duración completa.
      return a.now !== undefined && prev.turnEnd !== null ? { ...restored, turnEnd: clock(g.config, a.now) } : restored;
    }
    case "tick": {
      if (g.phase === "playing" && g.turnEnd !== null && a.now >= g.turnEnd) return endTurn(g, a.now);
      return g;
    }
  }
}
