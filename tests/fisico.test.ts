import { describe, expect, it } from "vitest";
import { randomAvatar } from "@/lib/avatar/config";
import { checkKey, newGame, positionLabel, reduce } from "@/lib/rules";
import type { Key } from "@/lib/rules";
import { newMemoryStore } from "@/lib/server/memory-store";
import { act, createRoom, join, read } from "@/lib/server/service";

const NOW = 6_000_000;
const av = randomAvatar("red", () => 0.3);
/** Clave real de la caja de imágenes de Maxter (empieza azul): la misma que lee el test de la foto del iPhone. */
const KEY = [..."rbbbr", ..."rnbbb", ..."brrnk", ..."rrbnn"] as Key[];

const fisica = () => ({ ...newGame(), config: { ...newGame().config, physical: true as const } });

describe("tablero físico · reglas", () => {
  it("nombra las posiciones A1…E4", () => {
    expect([0, 4, 5, 12, 19].map((i) => positionLabel(i, 5))).toEqual(["A1", "E1", "A2", "C3", "E4"]);
  });
  it("acepta la clave de la carta real y empieza el equipo que dice la foto", () => {
    expect(checkKey(KEY, "b")).toBe("4x5");
    const g = reduce(fisica(), { type: "startKey", key: KEY, start: "b", now: NOW });
    expect(g).toMatchObject({ phase: "playing", turn: "b", start: "b", config: { size: "4x5", physical: true, clueMode: "voice" } });
    expect(g.cards).toHaveLength(20);
    expect(g.cards[12]).toMatchObject({ text: "C3", key: "r", revealed: false });
  });
  it("rechaza claves con recuentos imposibles o quien empieza al revés", () => {
    expect(() => checkKey(KEY, "r")).toThrow("ERR:clave_invalida");
    expect(() => checkKey(KEY.slice(0, 19), "b")).toThrow("ERR:clave_invalida");
    expect(() => checkKey(KEY.map(() => "n" as Key), "b")).toThrow("ERR:clave_invalida");
  });
  it("no funciona en una partida en pantalla", () => {
    expect(() => reduce(newGame(), { type: "startKey", key: KEY, start: "b", now: NOW })).toThrow("ERR:no_se_puede");
  });
  it("sin pista: revelar un civil pasa el turno, un agente propio sigue, el asesino pierde", () => {
    let g = reduce(fisica(), { type: "startKey", key: KEY, start: "b", now: NOW });
    g = reduce(g, { type: "reveal", index: 1, now: NOW }); // B1 azul
    expect(g.turn).toBe("b");
    g = reduce(g, { type: "reveal", index: 10, now: NOW }); // A3 azul: sigue
    g = reduce(g, { type: "reveal", index: 13, now: NOW }); // D3 civil: pasa a rojo
    expect(g.turn).toBe("r");
    g = reduce(g, { type: "reveal", index: 14, now: NOW }); // E3 asesino: pierde el equipo en turno (rojo)
    expect(g).toMatchObject({ phase: "over", over: { win: "b", why: "assassin" } });
  });
});

describe("tablero físico · sala", () => {
  async function sala() {
    const store = newMemoryStore();
    const { code, screenToken } = await createRoom(store, NOW, { config: { physical: true } });
    const gm = await join(store, code, { name: "GM", team: "r", role: "jugador", avatar: av }, NOW);
    const amiga = await join(store, code, { name: "Ana", team: "b", role: "jugador", avatar: av }, NOW);
    return { store, code, screenToken, gm, amiga };
  }
  it("el GM empieza con la clave, la tele nunca la recibe y se lleva marcador y turno", async () => {
    const { store, code, screenToken, gm } = await sala();
    await act(store, code, gm.token, { type: "startKey", key: KEY, start: "b" }, NOW);
    const tele = await read(store, code, screenToken, NOW);
    expect(tele.game.cards.every((c) => c.key === undefined)).toBe(true);
    expect(JSON.stringify(tele)).not.toContain('"key"');
    expect(tele.game.left).toEqual({ r: 7, b: 8 });
    await act(store, code, gm.token, { type: "reveal", index: 12 }, NOW + 1000); // C3 rojo en turno azul → pasa
    const v = await read(store, code, screenToken, NOW + 1000);
    expect(v.game.turn).toBe("r");
    expect(v.game.cards[12]).toMatchObject({ text: "C3", revealed: true, key: "r" });
    expect(v.game.left).toEqual({ r: 6, b: 8 });
  });
  it("solo el GM puede empezar y una clave mala se rechaza", async () => {
    const { store, code, gm, amiga } = await sala();
    await expect(act(store, code, amiga.token, { type: "startKey", key: KEY, start: "b" }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(act(store, code, gm.token, { type: "startKey", key: KEY, start: "r" }, NOW)).rejects.toMatchObject({ code: "clave_invalida" });
  });
  it("«start» no existe en físico y «Nueva ronda» vuelve a pedir carta", async () => {
    const { store, code, gm } = await sala();
    await expect(act(store, code, gm.token, { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "no_se_puede" });
    await act(store, code, gm.token, { type: "startKey", key: KEY, start: "b" }, NOW);
    const { room } = await act(store, code, gm.token, { type: "restart" }, NOW);
    expect(room.game).toMatchObject({ phase: "lobby", cards: [] });
    expect(room.game.config.physical).toBe(true);
    await act(store, code, gm.token, { type: "startKey", key: KEY, start: "b" }, NOW);
  });
  it("se puede deshacer el último destape", async () => {
    const { store, code, gm } = await sala();
    await act(store, code, gm.token, { type: "startKey", key: KEY, start: "b" }, NOW);
    await act(store, code, gm.token, { type: "reveal", index: 3 }, NOW);
    const { room } = await act(store, code, gm.token, { type: "undo" }, NOW);
    expect(room.game.cards[3].revealed).toBe(false);
  });
});
