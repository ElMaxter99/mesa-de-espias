import { describe, expect, it } from "vitest";
import { generateBoard, remaining } from "@/lib/rules/board";
import { DEFAULT_CONFIG, newGame, reduce, guessesFor } from "@/lib/rules/reducer";
import { LAYOUTS } from "@/lib/rules/presets";
import { IMAGES } from "@/lib/rules/content";
import type { Config, Game, Team } from "@/lib/rules/types";

const NOW = 1_000_000;
const cfg = (o: Partial<Config> = {}): Config => ({ ...DEFAULT_CONFIG, ...o });
const started = (o: Partial<Config> = {}, seed = 7): Game => reduce(newGame(cfg(o)), { type: "start", seed, now: NOW });
const withClue = (g: Game, n = 2): Game => reduce(g, { type: "giveClue", word: "pista", n, now: NOW });
const find = (g: Game, pred: (k: string) => boolean) => g.cards.find((c) => !c.revealed && pred(c.key))!;

describe("generación del tablero", () => {
  for (const size of ["5x5", "4x5", "4x4"] as const) {
    it(`recuentos correctos en ${size}`, () => {
      const { cards, start } = generateBoard(cfg({ size }), 1);
      const l = LAYOUTS[size];
      expect(cards).toHaveLength(l.rows * l.cols);
      const other: Team = start === "r" ? "b" : "r";
      expect(remaining(cards, start)).toBe(l.starter);
      expect(remaining(cards, other)).toBe(l.other);
      expect(cards.filter((c) => c.key === "n")).toHaveLength(l.civil);
      expect(cards.filter((c) => c.key === "k")).toHaveLength(l.assassin);
    });
  }
  it("no repite cartas", () => {
    const { cards } = generateBoard(cfg({ content: "mixed" }), 3);
    expect(new Set(cards.map((c) => c.text)).size).toBe(cards.length);
  });
  it("es determinista y cambia con la semilla", () => {
    const a = generateBoard(cfg(), 5), b = generateBoard(cfg(), 5), c = generateBoard(cfg(), 6);
    expect(a).toEqual(b);
    expect(a.cards.map((x) => x.text)).not.toEqual(c.cards.map((x) => x.text));
  });
  it("mixto lleva palabras e imágenes y el modo imágenes solo imágenes", () => {
    expect(new Set(generateBoard(cfg({ content: "mixed" }), 2).cards.map((c) => c.kind))).toEqual(new Set(["w", "p"]));
    expect(new Set(generateBoard(cfg({ content: "images" }), 2).cards.map((c) => c.kind))).toEqual(new Set(["p"]));
  });
});

describe("pistas e intentos", () => {
  it("intentos = N+1; 0 o ilimitado sin tope", () => {
    expect(guessesFor(2)).toBe(3);
    expect(guessesFor(0)).toBeNull();
    expect(guessesFor(99)).toBeNull();
  });
  it("sin pista no se puede revelar en modo escrito", () => {
    expect(() => reduce(started(), { type: "reveal", index: 0, now: NOW })).toThrow("ERR:falta_pista");
  });
  it("en modo de voz no hay pista pero se puede revelar", () => {
    const g = started({ clueMode: "voice" });
    expect(() => reduce(g, { type: "giveClue", word: "x", n: 1, now: NOW })).toThrow("ERR:pista_de_voz");
    const c = find(g, (k) => k === g.turn);
    expect(reduce(g, { type: "reveal", index: c.i, now: NOW }).cards[c.i].revealed).toBe(true);
  });
  it("rechaza pistas vacías, repetidas y que estén en el tablero", () => {
    const g = started();
    expect(() => reduce(g, { type: "giveClue", word: "  ", n: 1, now: NOW })).toThrow("ERR:pista_invalida");
    const word = g.cards.find((c) => c.kind === "w")!.text;
    expect(() => reduce(g, { type: "giveClue", word, n: 1, now: NOW })).toThrow("ERR:pista_en_tablero");
    expect(() => reduce(withClue(g), { type: "giveClue", word: "otra", n: 1, now: NOW })).toThrow("ERR:ya_hay_pista");
  });
});

describe("revelar cartas", () => {
  it("agente propio: sigue el turno y gasta un intento", () => {
    const g = withClue(started(), 2);
    const c = find(g, (k) => k === g.turn);
    const r = reduce(g, { type: "reveal", index: c.i, now: NOW });
    expect(r.turn).toBe(g.turn);
    expect(r.guesses).toBe(2);
  });
  it("agotar los intentos pasa el turno solo", () => {
    let g = withClue(started(), 0);
    g = { ...g, guesses: 1 };
    const c = find(g, (k) => k === g.turn);
    const r = reduce(g, { type: "reveal", index: c.i, now: NOW });
    expect(r.turn).not.toBe(g.turn);
    expect(r.clue).toBeNull();
  });
  it("agente rival: cuenta para el rival y termina el turno", () => {
    const g = withClue(started());
    const rival: Team = g.turn === "r" ? "b" : "r";
    const c = find(g, (k) => k === rival);
    const r = reduce(g, { type: "reveal", index: c.i, now: NOW });
    expect(r.turn).toBe(rival);
    expect(remaining(r.cards, rival)).toBe(remaining(g.cards, rival) - 1);
  });
  it("civil termina el turno", () => {
    const g = withClue(started());
    const r = reduce(g, { type: "reveal", index: find(g, (k) => k === "n").i, now: NOW });
    expect(r.turn).not.toBe(g.turn);
    expect(r.phase).toBe("playing");
  });
  it("asesino: gana el otro equipo", () => {
    const g = withClue(started());
    const r = reduce(g, { type: "reveal", index: find(g, (k) => k === "k").i, now: NOW });
    expect(r.phase).toBe("over");
    expect(r.over).toEqual({ win: g.turn === "r" ? "b" : "r", why: "assassin" });
  });
  it("gana quien se queda sin agentes, aunque los revele el rival", () => {
    let g = withClue(started(), 99);
    const rival: Team = g.turn === "r" ? "b" : "r";
    // Se revelan todos los agentes del rival menos uno; el último lo revela el equipo en turno.
    const targets = g.cards.filter((c) => c.key === rival);
    g = { ...g, cards: g.cards.map((c) => (c.key === rival && c.i !== targets[0].i ? { ...c, revealed: true } : c)) };
    const r = reduce(g, { type: "reveal", index: targets[0].i, now: NOW });
    expect(r.over).toEqual({ win: rival, why: "all" });
  });
  it("no se puede revelar una carta ya revelada ni fuera de rango", () => {
    const g = withClue(started());
    const c = find(g, (k) => k === g.turn);
    const r = reduce(g, { type: "reveal", index: c.i, now: NOW });
    expect(() => reduce(r, { type: "reveal", index: c.i, now: NOW })).toThrow("ERR:ya_revelada");
    expect(() => reduce(g, { type: "reveal", index: 99, now: NOW })).toThrow("ERR:carta_invalida");
  });
  it("4x4 no tiene asesino", () => {
    expect(started({ size: "4x4" }).cards.some((c) => c.key === "k")).toBe(false);
  });
});

describe("turno, reloj y deshacer", () => {
  it("pasar turno cambia de equipo y limpia la pista", () => {
    const g = withClue(started());
    const r = reduce(g, { type: "pass", now: NOW });
    expect(r.turn).not.toBe(g.turn);
    expect(r.clue).toBeNull();
  });
  it("el reloj usa hora de fin absoluta y pasa el turno al vencer", () => {
    const g = started({ turnSeconds: 60 });
    expect(g.turnEnd).toBe(NOW + 60_000);
    expect(reduce(g, { type: "tick", now: NOW + 59_000 })).toBe(g);
    expect(reduce(g, { type: "tick", now: NOW + 60_000 }).turn).not.toBe(g.turn);
    expect(started({ turnSeconds: 0 }).turnEnd).toBeNull();
  });
  it("deshacer restaura carta, turno e intentos y hasta 40 pasos", () => {
    const g0 = withClue(started(), 1);
    const c = find(g0, (k) => k === "n");
    const g1 = reduce(g0, { type: "reveal", index: c.i, now: NOW });
    const g2 = reduce(g1, { type: "undo" });
    expect(g2.turn).toBe(g0.turn);
    expect(g2.cards[c.i].revealed).toBe(false);
    expect(g2.guesses).toBe(g0.guesses);
    let g = started({ clueMode: "voice" });
    for (let i = 0; i < 60; i++) g = reduce(g, { type: "pass", now: NOW });
    expect(g.undo).toHaveLength(40);
    expect(() => reduce(started(), { type: "undo" })).toThrow("ERR:nada_que_deshacer");
  });
  it("deshacer reabre una partida terminada por el asesino", () => {
    const g = withClue(started());
    const over = reduce(g, { type: "reveal", index: find(g, (k) => k === "k").i, now: NOW });
    const back = reduce(over, { type: "undo" });
    expect(back.phase).toBe("playing");
    expect(back.over).toBeNull();
  });
  it("no se puede empezar dos veces", () => {
    expect(() => reduce(started(), { type: "start", seed: 1, now: NOW })).toThrow("ERR:ya_empezada");
  });
});

describe("cartas de imagen", () => {
  const cfg = (content: "images" | "mixed", size: "5x5" | "4x5" | "4x4" = "5x5") => ({ ...DEFAULT_CONFIG, content, size });
  it("modo imágenes: todas con id, sin repetir y con ficheros existentes", async () => {
    const { existsSync } = await import("node:fs");
    const b = generateBoard(cfg("images"), 11);
    expect(b.cards.every((c) => c.kind === "p" && c.img)).toBe(true);
    expect(new Set(b.cards.map((c) => c.img)).size).toBe(25);
    for (const c of b.cards) expect(existsSync(`public/cartas/${c.img}.webp`)).toBe(true);
  });
  it("evita etiquetas repetidas entre las imágenes de un tablero", () => {
    const tags = (id: string) => IMAGES.find((x) => x.id === id)!.tags;
    for (let seed = 1; seed <= 20; seed++) {
      const all = generateBoard(cfg("images", "4x5"), seed).cards.flatMap((c) => tags(c.img!));
      expect(new Set(all).size).toBe(all.length);
    }
  });
  it("modo mixto: mitad palabras y mitad imágenes", () => {
    const b = generateBoard(cfg("mixed"), 5);
    expect(b.cards.filter((c) => c.kind === "p")).toHaveLength(12);
    expect(b.cards.filter((c) => c.kind === "w")).toHaveLength(13);
  });
  it("el catálogo son 150 imágenes con fichero y 1 a 3 etiquetas", async () => {
    const { existsSync } = await import("node:fs");
    expect(IMAGES).toHaveLength(150);
    for (const im of IMAGES) {
      expect(existsSync(`public/cartas/${im.id}.webp`)).toBe(true);
      expect(im.tags.length).toBeGreaterThanOrEqual(1);
      expect(im.tags.length).toBeLessThanOrEqual(3);
    }
  });
});
