import { describe, expect, it } from "vitest";
import { randomAvatar } from "@/lib/avatar/config";
import { register } from "@/lib/server/accounts";
import { newMemoryStore } from "@/lib/server/memory-store";
import { act, createPairing, createRoom, join, linkPairing, PAIR_TTL_MS, pollPairing, PRESENCE_MS, read, screenByCode } from "@/lib/server/service";

const NOW = 9_000_000;
const av = randomAvatar("red", () => 0.3);
const J = (name: string, team: "r" | "b" = "r", role: "jefe" | "jugador" = "jugador") => ({ name, team, role, avatar: av });

async function sala(coop = false) {
  const store = newMemoryStore();
  const { code, screenToken } = await createRoom(store, NOW, coop ? { coop: { turns: 9 } } : {});
  const ana = await join(store, code, J("Ana", "r", "jefe"), NOW);
  const luis = await join(store, code, J("Luis", "b", "jefe"), NOW);
  return { store, code, screenToken, ana, luis };
}
const players = async (s: Awaited<ReturnType<typeof sala>>, now = NOW) => (await read(s.store, s.code, s.ana.token, now)).players;

describe.each([false, true])("jugadores · cooperativo=%s", (coop) => {
  it("un jugador cambia su nombre y su avatar, pero no puede repetir uno ajeno", async () => {
    const s = await sala(coop);
    await act(s.store, s.code, s.luis.token, { type: "profile", name: "Lucho", avatar: av }, NOW);
    expect((await players(s)).map((p) => p.name)).toEqual(["Ana", "Lucho"]);
    await expect(act(s.store, s.code, s.luis.token, { type: "profile", name: " ana ", avatar: av }, NOW)).rejects.toMatchObject({ code: "nombre_repetido" });
    await expect(join(s.store, s.code, J("ANA", "b"), NOW)).rejects.toMatchObject({ code: "nombre_repetido" });
  });
  it("en la sala cambia de equipo y de rol; en partida ya no", async () => {
    const s = await sala(coop);
    const leo = await join(s.store, s.code, J("Leo"), NOW);
    await expect(act(s.store, s.code, leo.token, { type: "selfRole", team: "r", role: "jefe" }, NOW)).rejects.toMatchObject({ code: "jefe_ocupado" });
    await act(s.store, s.code, leo.token, { type: "selfRole", team: "b", role: "jugador" }, NOW);
    expect((await players(s)).find((p) => p.name === "Leo")?.team).toBe("b");
    await act(s.store, s.code, s.ana.token, { type: "start" }, NOW, 3);
    await expect(act(s.store, s.code, leo.token, { type: "selfRole", team: "r", role: "jugador" }, NOW)).rejects.toMatchObject({ code: "ya_empezada" });
    await act(s.store, s.code, leo.token, { type: "profile", name: "Leonor", avatar: av }, NOW); // el nombre sí
  });
  it("salir libera el hueco, invalida el token y deja entrar de nuevo con otro nombre y rol", async () => {
    const s = await sala(coop);
    await act(s.store, s.code, s.luis.token, { type: "leave" }, NOW);
    expect((await players(s)).map((p) => p.name)).toEqual(["Ana"]);
    await expect(read(s.store, s.code, s.luis.token, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await join(s.store, s.code, J("Lucía", "b", "jefe"), NOW); // su cara vuelve a estar libre
  });
  it("si se va el anfitrión de una sala sin cuenta, lo hereda el siguiente", async () => {
    const s = await sala(coop);
    await act(s.store, s.code, s.ana.token, { type: "leave" }, NOW);
    expect((await read(s.store, s.code, s.luis.token, NOW)).you).toMatchObject({ host: true });
  });
  it("presencia: pasa a desconectado a los 40 s sin avisar y vuelve con un ping", async () => {
    const s = await sala(coop);
    expect((await players(s, NOW + PRESENCE_MS - 1)).every((p) => p.online)).toBe(true);
    const later = NOW + PRESENCE_MS + 1;
    expect((await players(s, later)).map((p) => p.online)).toEqual([false, false]);
    await act(s.store, s.code, s.luis.token, { type: "ping" }, later);
    expect((await players(s, later)).map((p) => p.online)).toEqual([false, true]);
  });
  it("el anfitrión retira, restaura y expulsa; los demás no", async () => {
    const s = await sala(coop);
    const leo = await join(s.store, s.code, J("Leo"), NOW);
    const id = (await players(s)).find((p) => p.name === "Luis")!.id;
    await expect(act(s.store, s.code, leo.token, { type: "retire", playerId: id }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await act(s.store, s.code, s.ana.token, { type: "retire", playerId: id }, NOW);
    expect((await read(s.store, s.code, s.ana.token, NOW)).retired.map((p) => p.name)).toEqual(["Luis"]);
    expect((await players(s)).map((p) => p.name)).toEqual(["Ana", "Leo"]);
    // retirado: libera la cara B (otro puede ser jefe) y no puede actuar
    await expect(act(s.store, s.code, s.luis.token, { type: "selfRole", team: "b", role: "jefe" }, NOW)).rejects.toMatchObject({ code: "retirado" });
    await expect(act(s.store, s.code, s.ana.token, { type: "start" }, NOW, 1)).rejects.toMatchObject({ code: "faltan_jefes" });
    const sub = await join(s.store, s.code, J("Sara", "b", "jefe"), NOW);
    await act(s.store, s.code, s.ana.token, { type: "restore", playerId: id }, NOW);
    expect((await read(s.store, s.code, s.ana.token, NOW)).retired).toEqual([]);
    expect((await players(s)).find((p) => p.name === "Luis")).toMatchObject({ role: "jugador" }); // su cara ya tenía jefe
    await act(s.store, s.code, s.ana.token, { type: "kick", playerId: id }, NOW);
    await expect(read(s.store, s.code, s.luis.token, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    expect(sub.playerId).toBeTruthy();
    await expect(act(s.store, s.code, s.ana.token, { type: "kick", playerId: (await players(s))[0].id }, NOW)).rejects.toMatchObject({ code: "no_se_puede" });
  });
  it("cerrar altas y poner tope impiden entrar, y se pueden reabrir", async () => {
    const s = await sala(coop);
    await act(s.store, s.code, s.ana.token, { type: "joinPolicy", closed: true, maxPlayers: 8 }, NOW);
    await expect(join(s.store, s.code, J("Leo"), NOW)).rejects.toMatchObject({ code: "altas_cerradas" });
    await expect(act(s.store, s.code, s.luis.token, { type: "joinPolicy", closed: false, maxPlayers: 8 }, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await act(s.store, s.code, s.ana.token, { type: "joinPolicy", closed: false, maxPlayers: 2 }, NOW);
    await expect(join(s.store, s.code, J("Leo"), NOW)).rejects.toMatchObject({ code: "sala_llena" });
    expect((await read(s.store, s.code, s.ana.token, NOW)).policy).toEqual({ closed: false, maxPlayers: 2 });
  });
});

describe("vincular la tele", () => {
  async function gm() {
    const store = newMemoryStore();
    const account = await register(store, { email: "gm@ejemplo.test", name: "GM", password: "contraseña-larga" });
    const otraAcc = await register(store, { email: "otra@ejemplo.test", name: "Otra", password: "contraseña-larga" });
    const { code, screenToken } = await createRoom(store, NOW, { owner: account, store });
    return { store, account, otra: otraAcc, code, screenToken };
  }
  it("la tele espera, el GM liga su sala y la tele recoge su token una sola vez", async () => {
    const g = await gm();
    const p = await createPairing(g.store, NOW);
    expect(await pollPairing(g.store, p.code, p.secret, NOW + 1000)).toMatchObject({ status: "waiting" });
    await linkPairing(g.store, p.code, g.code, g.account, NOW + 2000);
    expect(await pollPairing(g.store, p.code, p.secret, NOW + 3000)).toEqual({ status: "linked", room: g.code, screenToken: g.screenToken });
    await expect(pollPairing(g.store, p.code, p.secret, NOW + 4000)).rejects.toMatchObject({ code: "vinculo_no_existe" });
  });
  it("sin el secreto no se puede recoger y solo el dueño liga su sala", async () => {
    const g = await gm();
    const p = await createPairing(g.store, NOW);
    await expect(pollPairing(g.store, p.code, "otro", NOW)).rejects.toMatchObject({ code: "vinculo_no_existe" });
    await expect(linkPairing(g.store, p.code, g.code, g.otra, NOW)).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(linkPairing(g.store, "ZZZZ", g.code, g.account, NOW)).rejects.toMatchObject({ code: "vinculo_no_existe" });
  });
  it("caduca a los 10 minutos", async () => {
    const g = await gm();
    const p = await createPairing(g.store, NOW);
    await expect(linkPairing(g.store, p.code, g.code, g.account, NOW + PAIR_TTL_MS)).rejects.toMatchObject({ code: "vinculo_caducado" });
    await expect(pollPairing(g.store, p.code, p.secret, NOW + PAIR_TTL_MS)).rejects.toMatchObject({ code: "vinculo_caducado" });
  });
  it("con el código de sala la tele solo recibe la vista pública", async () => {
    const g = await gm();
    const t = await screenByCode(g.store, g.code);
    expect(t).toBe(g.screenToken);
    await expect(screenByCode(g.store, "ZZZZ")).rejects.toMatchObject({ code: "sala_no_existe" });
    expect((await read(g.store, g.code, t, NOW)).you).toEqual({ kind: "screen" });
  });
});
