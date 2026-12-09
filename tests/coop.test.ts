import { describe, expect, it } from "vitest";
import { COOP_DEFAULT, COOP_TOTAL, generateCoopBoard, greensFound, newCoop, reduceCoop, type CoopConfig, type CoopGame } from "@/lib/rules/coop";

const NOW = 1_000_000;
const cfg = (o: Partial<CoopConfig> = {}): CoopConfig => ({ ...COOP_DEFAULT, ...o });
const started = (o: Partial<CoopConfig> = {}, seed = 3): CoopGame => reduceCoop(newCoop(cfg(o)), { type: "start", seed, now: NOW });
const clue = (g: CoopGame, n = 2) => reduceCoop(g, { type: "giveClue", word: "pista", n, now: NOW });
const idx = (g: CoopGame, pred: (a: string, b: string) => boolean, face?: "A" | "B") =>
  g.cards.find((c) => c.done === null && pred(c.keyA, c.keyB) && !(face && c.neutral.includes(face)))!.i;
const reveal = (g: CoopGame, index: number, face?: "A" | "B") => reduceCoop(g, { type: "reveal", index, now: NOW, face });

describe("tablero cooperativo", () => {
  for (const seed of [1, 2, 3, 99]) {
    it(`cada cara tiene 9 verdes y 3 asesinos y hay 15 agentes distintos (semilla ${seed})`, () => {
      const cards = generateCoopBoard(cfg(), seed);
      expect(cards).toHaveLength(25);
      for (const f of ["keyA", "keyB"] as const) {
        expect(cards.filter((c) => c[f] === "g")).toHaveLength(9);
        expect(cards.filter((c) => c[f] === "k")).toHaveLength(3);
        expect(cards.filter((c) => c[f] === "n")).toHaveLength(13);
      }
      expect(cards.filter((c) => c.keyA === "g" || c.keyB === "g")).toHaveLength(COOP_TOTAL);
      expect(new Set(cards.map((c) => c.text)).size).toBe(25);
    });
  }
  it("es determinista", () => {
    expect(generateCoopBoard(cfg(), 5)).toEqual(generateCoopBoard(cfg(), 5));
  });
});

describe("turnos", () => {
  it("empieza en la cara A con todos los turnos", () => {
    const g = started({ turns: 11 });
    expect(g.phase).toBe("playing");
    expect(g.turnsLeft).toBe(11);
    expect(g.giver).toBe("A");
  });
  it("no se puede adivinar sin pista", () => {
    const g = started();
    expect(() => reveal(g, 0)).toThrow("ERR:falta_pista");
  });
  it("la pista no puede ser una palabra del tablero", () => {
    const g = started();
    expect(() => reduceCoop(g, { type: "giveClue", word: g.cards[0].text, n: 1, now: NOW })).toThrow("ERR:pista_en_tablero");
  });
  it("acertar con la clave del jefe no gasta turno y suma un agente", () => {
    const g = clue(started());
    const n = reveal(g, idx(g, (a) => a === "g"));
    expect(greensFound(n.cards)).toBe(1);
    expect(n.turnsLeft).toBe(9);
    expect(n.giver).toBe("A");
    expect(n.guesses).toBe(2);
  });
  it("un neutral gasta el turno y cambia de cara; solo tapa esa cara", () => {
    const g = clue(started());
    const i = idx(g, (a, b) => a === "n" && b === "g");
    const n = reveal(g, i);
    expect(n.turnsLeft).toBe(8);
    expect(n.giver).toBe("B");
    expect(n.clue).toBeNull();
    expect(n.cards[i].neutral).toEqual(["A"]);
    // La cara B aún puede encontrar ese agente.
    const r = reveal(clue(n), i);
    expect(r.cards[i].done).toBe("g");
  });
  it("no se repite un neutral de la misma cara", () => {
    let g = clue(started());
    const i = idx(g, (a, b) => a === "n" && b === "n");
    g = reveal(g, i); // turno de B
    g = clue(g);
    g = reveal(g, idx(g, (_a, b) => b === "g")); // acierta B
    g = reduceCoop(g, { type: "pass", now: NOW }); // vuelve A
    g = clue(g);
    expect(() => reveal(g, i)).toThrow("ERR:ya_revelada");
  });
  it("agotar los intentos (n+1) acaba el turno", () => {
    let g = clue(started(), 1);
    g = reveal(g, idx(g, (a) => a === "g"));
    g = reveal(g, idx(g, (a) => a === "g"));
    expect(g.turnsLeft).toBe(8);
    expect(g.giver).toBe("B");
  });
  it("pasar gasta un turno", () => {
    const g = reduceCoop(clue(started()), { type: "pass", now: NOW });
    expect(g.turnsLeft).toBe(8);
    expect(g.giver).toBe("B");
  });
  it("un asesino de la cara del jefe pierde", () => {
    const g = clue(started());
    const n = reveal(g, idx(g, (a) => a === "k"));
    expect(n.phase).toBe("over");
    expect(n.over).toEqual({ win: false, why: "assassin" });
  });
  it("el reloj vencido gasta el turno", () => {
    const g = started();
    const n = reduceCoop(g, { type: "tick", now: NOW + 91_000 });
    expect(n.turnsLeft).toBe(8);
    expect(n.giver).toBe("B");
    expect(reduceCoop(g, { type: "tick", now: NOW + 1_000 })).toBe(g);
  });
});

/** Juega hasta quedarse sin turnos, sin acertar nada. */
function burn(g: CoopGame): CoopGame {
  let x = g;
  while (x.phase === "playing" && !x.suddenDeath) x = reduceCoop(x, { type: "pass", now: NOW });
  return x;
}

describe("muerte súbita y final", () => {
  it("sin turnos y con la muerte súbita activa empieza la ronda final sin pistas", () => {
    const g = burn(started({ turns: 7 }));
    expect(g.phase).toBe("playing");
    expect(g.suddenDeath).toBe(true);
    expect(g.turnsLeft).toBe(0);
    expect(() => clue(g)).toThrow("ERR:muerte_subita");
    expect(() => reduceCoop(g, { type: "pass", now: NOW })).toThrow("ERR:muerte_subita");
  });
  it("sin la muerte súbita, agotar los turnos pierde", () => {
    const g = burn(started({ suddenDeath: false }));
    expect(g.over).toEqual({ win: false, why: "turns" });
  });
  it("en muerte súbita hay que indicar la cara y un acierto no gasta nada", () => {
    const g = burn(started());
    expect(() => reveal(g, 0)).toThrow("ERR:falta_cara");
    const i = idx(g, (_a, b) => b === "g");
    const n = reveal(g, i, "B");
    expect(n.cards[i].done).toBe("g");
    expect(n.phase).toBe("playing");
  });
  it("en muerte súbita un neutral pierde", () => {
    const g = burn(started());
    const n = reveal(g, idx(g, (a) => a === "n"), "A");
    expect(n.over).toEqual({ win: false, why: "sudden" });
  });
  it("en muerte súbita un asesino pierde", () => {
    const g = burn(started());
    const n = reveal(g, idx(g, (_a, b) => b === "k"), "B");
    expect(n.over).toEqual({ win: false, why: "sudden" });
  });
  it("se gana al salvar los 15, también en muerte súbita", () => {
    let g = burn(started());
    for (const c of g.cards.filter((c) => c.keyA === "g" || c.keyB === "g")) {
      g = reveal(g, c.i, c.keyA === "g" ? "A" : "B");
    }
    expect(g.over).toEqual({ win: true, why: "all" });
  });
  it("se gana en juego normal con los 15 a salvo y turnos de sobra", () => {
    let g = started();
    g = clue(g, 9);
    for (const c of g.cards.filter((c) => c.keyA === "g")) g = reveal(g, c.i);
    expect(greensFound(g.cards)).toBe(9);
    expect(g.phase).toBe("playing");
    g = reduceCoop(g, { type: "pass", now: NOW });
    g = clue(g, 9);
    for (const c of g.cards.filter((c) => c.keyB === "g" && c.done === null)) g = reveal(g, c.i);
    expect(g.over).toEqual({ win: true, why: "all" });
    expect(g.turnsLeft).toBe(8);
  });
});

describe("contenido del tablero cooperativo", () => {
  const board = (content: "words" | "images" | "mixed", seed = 3) => generateCoopBoard({ ...COOP_DEFAULT, content }, seed);
  it("palabras: 25 palabras distintas, sin imágenes", () => {
    const b = board("words");
    expect(b.every((c) => c.kind === "w" && !c.img)).toBe(true);
    expect(new Set(b.map((c) => c.text)).size).toBe(25);
  });
  it("imágenes: 25 imágenes distintas, sin pack de palabras", () => {
    const b = board("images");
    expect(b.every((c) => c.kind === "p" && c.img)).toBe(true);
    expect(new Set(b.map((c) => c.img)).size).toBe(25);
    expect(generateCoopBoard({ ...COOP_DEFAULT, content: "images", pack: "no-existe" }, 3)).toHaveLength(25);
  });
  it("mixto: 12 imágenes y 13 palabras", () => {
    const b = board("mixed");
    expect(b.filter((c) => c.kind === "p")).toHaveLength(12);
    expect(b.filter((c) => c.kind === "w")).toHaveLength(13);
  });
  it("las claves cumplen siempre el reparto 9/3/13 por cara y 15 agentes distintos, sea cual sea el contenido", () => {
    for (const content of ["words", "images", "mixed"] as const) {
      const b = board(content, 11);
      for (const k of ["keyA", "keyB"] as const) {
        expect(b.filter((c) => c[k] === "g")).toHaveLength(9);
        expect(b.filter((c) => c[k] === "k")).toHaveLength(3);
      }
      expect(b.filter((c) => c.keyA === "g" || c.keyB === "g")).toHaveLength(15);
    }
  });
});
