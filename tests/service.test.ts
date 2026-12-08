import { describe, expect, it } from "vitest";
import { randomAvatar } from "@/lib/avatar/config";
import { newMemoryStore } from "@/lib/server/memory-store";
import { act, createRoom, join, read } from "@/lib/server/service";
import type { RoomStore } from "@/lib/server/types";

const NOW = 5_000_000;
const av = randomAvatar("red", () => 0.3);

async function setup(store: RoomStore = newMemoryStore()) {
  const { code, screenToken } = await createRoom(store, NOW);
  const ana = await join(store, code, { name: "Ana", team: "r", role: "jefe", avatar: av }, NOW);
  const marta = await join(store, code, { name: "Marta", team: "b", role: "jefe", avatar: av }, NOW);
  const leo = await join(store, code, { name: "Leo", team: "r", role: "jugador", avatar: av }, NOW);
  return { store, code, screenToken, ana, marta, leo };
}

describe("salas", () => {
  it("crea códigos de 4 caracteres sin letras ambiguas", async () => {
    const { code } = await createRoom(newMemoryStore());
    expect(code).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
  });
  it("el primero en entrar lleva la partida y solo hay un jefe por equipo", async () => {
    const { store, code, ana } = await setup();
    const v = await read(store, code, ana.token, NOW);
    expect(v.you).toMatchObject({ kind: "player", host: true, role: "jefe" });
    await expect(join(store, code, { name: "Otro", team: "r", role: "jefe", avatar: av }, NOW)).rejects.toMatchObject({ code: "jefe_ocupado" });
  });
  it("no se empieza sin los dos jefes", async () => {
    const store = newMemoryStore();
    const { code } = await createRoom(store, NOW);
    const ana = await join(store, code, { name: "Ana", team: "r", role: "jefe", avatar: av }, NOW);
    await expect(act(store, code, ana.token, { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "faltan_jefes" });
  });
  it("solo quien lleva la partida configura, empieza y deshace", async () => {
    const { store, code, marta } = await setup();
    await expect(act(store, code, marta.token, { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(act(store, code, "token-falso", { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "no_autorizado" });
  });
});

describe("privacidad de la clave", () => {
  it("solo los jefes reciben el color de las cartas sin revelar", async () => {
    const { store, code, screenToken, ana, marta, leo } = await setup();
    await act(store, code, ana.token, { type: "start" }, NOW, 11);
    const keyed = async (tk: string) => (await read(store, code, tk, NOW)).game.cards.filter((c) => c.key !== undefined).length;
    expect(await keyed(ana.token)).toBe(25);
    expect(await keyed(marta.token)).toBe(25);
    expect(await keyed(leo.token)).toBe(0);
    expect(await keyed(screenToken)).toBe(0);
    const json = JSON.stringify(await read(store, code, leo.token, NOW));
    expect(json).not.toContain('"undo"');
    expect(json).not.toContain(ana.token);
  });
  it("al terminar la partida todos ven la clave", async () => {
    const { store, code, ana, marta, leo } = await setup();
    await act(store, code, ana.token, { type: "start" }, NOW, 11);
    const v = await read(store, code, ana.token, NOW);
    const driver = v.game.turn === "r" ? ana : marta;
    await act(store, code, driver.token, { type: "giveClue", word: "x", n: 1 }, NOW);
    const killer = v.game.cards.find((c) => c.key === "k")!;
    await act(store, code, driver.token, { type: "reveal", index: killer.i }, NOW);
    const after = await read(store, code, leo.token, NOW);
    expect(after.game.phase).toBe("over");
    expect(after.game.cards.every((c) => c.key !== undefined)).toBe(true);
  });
});

describe("turnos", () => {
  it("solo el jefe del equipo en turno (o quien lleva la partida) puede revelar", async () => {
    const { store, code, ana, marta, leo } = await setup();
    await act(store, code, ana.token, { type: "start" }, NOW, 21);
    const v = await read(store, code, ana.token, NOW);
    const turnJefe = v.game.turn === "r" ? ana : marta;
    const rivalJefe = v.game.turn === "r" ? marta : ana;
    await act(store, code, turnJefe.token, { type: "giveClue", word: "faro", n: 1 }, NOW);
    await expect(act(store, code, leo.token, { type: "reveal", index: 0 }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    // Quien lleva la partida (Ana) puede corregir siempre; el jefe rival, si no lleva la partida, no.
    if (rivalJefe !== ana) {
      await expect(act(store, code, rivalJefe.token, { type: "reveal", index: 0 }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    } else {
      await expect(act(store, code, rivalJefe.token, { type: "reveal", index: 0 }, NOW)).resolves.toBeDefined();
    }
  });
  it("el reloj pasa el turno al leer la sala pasada la hora de fin", async () => {
    const { store, code, ana } = await setup();
    await act(store, code, ana.token, { type: "start" }, NOW, 5);
    const a = await read(store, code, ana.token, NOW);
    const b = await read(store, code, ana.token, NOW + 91_000);
    expect(b.game.turn).not.toBe(a.game.turn);
  });
  it("otra partida conserva sala, equipos y roles y baraja un tablero nuevo", async () => {
    const { store, code, ana, marta } = await setup();
    await act(store, code, ana.token, { type: "start" }, NOW, 5);
    const a = await read(store, code, ana.token, NOW);
    await act(store, code, ana.token, { type: "restart" }, NOW, 6);
    const b = await read(store, code, ana.token, NOW);
    expect(b.players).toHaveLength(3);
    expect(b.game.phase).toBe("playing");
    expect(b.game.cards.map((c) => c.text)).not.toEqual(a.game.cards.map((c) => c.text));
    expect(marta.token).toBeTruthy();
  });
});

describe("reloj en las acciones", () => {
  it("una acción tardía pasa el turno antes de autorizarse", async () => {
    const { store, code, ana, marta } = await setup();
    await act(store, code, ana.token, { type: "config", config: { content: "words", size: "5x5", pack: "cotidiano", clueMode: "typed", turnSeconds: 60 } }, NOW);
    await act(store, code, ana.token, { type: "start" }, NOW, 7);
    const v0 = await read(store, code, ana.token, NOW);
    const late = NOW + 61_000;
    // el anfitrión da pista tarde: antes se pasa el turno, así que la pista cuenta para el rival
    await act(store, code, ana.token, { type: "giveClue", word: "luna", n: 1 }, late);
    const v1 = await read(store, code, ana.token, late);
    expect(v1.game.turn).not.toBe(v0.game.turn);
    expect(v1.game.clue?.word).toBe("luna");
    expect(v1.game.turnEnd).toBe(late + 60_000);
    void marta;
  });
  it("«Pasar turno» tras vencer el reloj no salta también el turno del rival", async () => {
    const { store, code, ana } = await setup();
    await act(store, code, ana.token, { type: "config", config: { content: "words", size: "5x5", pack: "cotidiano", clueMode: "typed", turnSeconds: 60 } }, NOW);
    await act(store, code, ana.token, { type: "start" }, NOW, 7);
    const v0 = await read(store, code, ana.token, NOW);
    const late = NOW + 61_000;
    await act(store, code, ana.token, { type: "pass" }, late); // el turno ya había vencido: pasa solo una vez
    const v1 = await read(store, code, ana.token, late);
    expect(v1.game.turn).not.toBe(v0.game.turn);
  });
  it("deshacer reinicia el reloj del turno restaurado", async () => {
    const { store, code, ana } = await setup();
    await act(store, code, ana.token, { type: "config", config: { content: "words", size: "5x5", pack: "cotidiano", clueMode: "typed", turnSeconds: 60 } }, NOW);
    await act(store, code, ana.token, { type: "start" }, NOW, 7);
    await act(store, code, ana.token, { type: "pass" }, NOW + 1000);
    const later = NOW + 500_000;
    await act(store, code, ana.token, { type: "undo" }, later);
    const v = await read(store, code, ana.token, later + 1000);
    expect(v.game.turnEnd).toBe(later + 60_000);
  });
});
