import { describe, expect, it } from "vitest";
import { randomAvatar } from "@/lib/avatar/config";
import { newMemoryStore } from "@/lib/server/memory-store";
import { act, createRoom, join, read } from "@/lib/server/service";
import type { RoomStore } from "@/lib/server/types";

const NOW = 5_000_000;
const av = randomAvatar("red", () => 0.3);

async function setup(store: RoomStore = newMemoryStore(), coop = { turns: 9 as const }) {
  const { code, screenToken } = await createRoom(store, NOW, { coop });
  const ana = await join(store, code, { name: "Ana", team: "r", role: "jefe", avatar: av }, NOW); // cara A, anfitriona
  const luis = await join(store, code, { name: "Luis", team: "b", role: "jefe", avatar: av }, NOW); // cara B
  const leo = await join(store, code, { name: "Leo", team: "r", role: "jugador", avatar: av }, NOW);
  return { store, code, screenToken, ana, luis, leo };
}
const start = (s: Awaited<ReturnType<typeof setup>>) => act(s.store, s.code, s.ana.token, { type: "start" }, NOW, 7);

describe("sala cooperativa (servicio)", () => {
  it("la sala nace cooperativa y no empieza sin los dos jefes", async () => {
    const store = newMemoryStore();
    const { code } = await createRoom(store, NOW, { coop: { turns: 7 } });
    const ana = await join(store, code, { name: "Ana", team: "r", role: "jefe", avatar: av }, NOW);
    const v = await read(store, code, ana.token, NOW);
    expect(v.coop?.config.turns).toBe(7);
    expect(v.coop?.phase).toBe("lobby");
    await expect(act(store, code, ana.token, { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "faltan_jefes" });
  });
  it("la tele nunca recibe claves; cada jefe solo la suya; al terminar, las dos", async () => {
    const s = await setup();
    await start(s);
    const tele = await read(s.store, s.code, s.screenToken, NOW);
    expect(JSON.stringify(tele)).not.toMatch(/"mine"|"keys"|keyA|keyB/);
    const a = await read(s.store, s.code, s.ana.token, NOW);
    const b = await read(s.store, s.code, s.luis.token, NOW);
    const leo = await read(s.store, s.code, s.leo.token, NOW);
    expect(a.coop!.cards.filter((c) => c.mine === "g")).toHaveLength(9);
    expect(a.coop!.cards.filter((c) => c.mine === "k")).toHaveLength(3);
    expect(b.coop!.cards.filter((c) => c.mine === "g")).toHaveLength(9);
    expect(a.coop!.cards.map((c) => c.mine)).not.toEqual(b.coop!.cards.map((c) => c.mine));
    expect(JSON.stringify(leo)).not.toMatch(/"mine"|"keys"/);
    expect(a.coop!.cards.every((c) => !c.keys)).toBe(true);
  });
  it("da la pista el jefe de la cara en turno y adivina el de la otra", async () => {
    const s = await setup();
    await start(s);
    await expect(act(s.store, s.code, s.luis.token, { type: "giveClue", word: "noche", n: 2 }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(act(s.store, s.code, s.leo.token, { type: "giveClue", word: "noche", n: 2 }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await act(s.store, s.code, s.ana.token, { type: "giveClue", word: "noche", n: 2 }, NOW);
    await expect(act(s.store, s.code, s.ana.token, { type: "reveal", index: 0 }, NOW)).resolves.toBeDefined();
  });
  it("acertar con la clave de la cara que da la pista suma un agente", async () => {
    const s = await setup();
    await start(s);
    await act(s.store, s.code, s.ana.token, { type: "giveClue", word: "noche", n: 2 }, NOW);
    const a = await read(s.store, s.code, s.ana.token, NOW);
    const green = a.coop!.cards.find((c) => c.mine === "g")!.i;
    const { room } = await act(s.store, s.code, s.luis.token, { type: "reveal", index: green }, NOW);
    expect(room.coop!.cards[green].done).toBe("g");
    const v = await read(s.store, s.code, s.screenToken, NOW);
    expect(v.coop!.found).toBe(1);
    expect(v.coop!.turnsLeft).toBe(9);
  });
  it("las acciones por equipos no valen en cooperativo", async () => {
    const s = await setup();
    await start(s);
    await expect(act(s.store, s.code, s.ana.token, { type: "undo" }, NOW)).rejects.toMatchObject({ code: "no_se_puede" });
  });
  it("coopConfig solo en salas cooperativas y solo el anfitrión", async () => {
    const s = await setup();
    const cfg = { turns: 11 as const, turnSeconds: 0 as const, suddenDeath: false, pack: "cotidiano", content: "words" as const };
    await expect(act(s.store, s.code, s.luis.token, { type: "coopConfig", config: cfg }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await act(s.store, s.code, s.ana.token, { type: "coopConfig", config: cfg }, NOW);
    expect((await read(s.store, s.code, s.ana.token, NOW)).coop!.turnsLeft).toBe(11);
    const normal = newMemoryStore();
    const r = await createRoom(normal, NOW);
    const p = await join(normal, r.code, { name: "Ana", team: "r", role: "jefe", avatar: av }, NOW);
    await expect(act(normal, r.code, p.token, { type: "coopConfig", config: cfg }, NOW)).rejects.toMatchObject({ code: "no_se_puede" });
  });
  it("el reloj vencido gasta el turno al leer", async () => {
    const s = await setup();
    await start(s);
    const v = await read(s.store, s.code, s.screenToken, NOW + 91_000);
    expect(v.coop!.turnsLeft).toBe(8);
    expect(v.coop!.giver).toBe("B");
  });
  it("en muerte súbita cada jefe toca cartas que se juzgan con la clave de su compañero y un fallo termina la partida, mostrando las dos claves", async () => {
    const s = await setup();
    await start(s);
    let t = NOW;
    for (let i = 0; i < 9; i++) await act(s.store, s.code, s.ana.token, { type: "pass" }, t);
    const sd = await read(s.store, s.code, s.screenToken, t);
    expect(sd.coop!.suddenDeath).toBe(true);
    // Luis (cara B) toca una carta que en la clave de Ana (cara A) es neutral: error.
    const a = await read(s.store, s.code, s.ana.token, t);
    const bad = a.coop!.cards.find((c) => c.mine === "n")!.i;
    await act(s.store, s.code, s.luis.token, { type: "reveal", index: bad }, t);
    const end = await read(s.store, s.code, s.screenToken, t);
    expect(end.coop!.over).toMatchObject({ win: false, why: "sudden" });
    expect(end.coop!.cards.every((c) => c.keys)).toBe(true);
  });
});
