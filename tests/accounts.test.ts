import { beforeEach, describe, expect, it } from "vitest";
import { randomAvatar } from "@/lib/avatar/config";
import { adminDeleteUser, login, register } from "@/lib/server/accounts";
import { hashPassword, makeSession, readSession, verifyPassword } from "@/lib/server/auth";
import { newMemoryStore } from "@/lib/server/memory-store";
import { act, createRoom, join, screenTokenFor } from "@/lib/server/service";
import { DEFAULT_SETTINGS } from "@/lib/server/types";

const av = randomAvatar("red", () => 0.3);
const reg = (s: ReturnType<typeof newMemoryStore>, email: string) => register(s, { email, name: "GM", password: "contraseña-larga" });

beforeEach(() => {
  process.env.SUPERADMIN_EMAIL = "root@casa.test";
});

describe("contraseñas y sesión", () => {
  it("hash verificable, sesión firmada y caducable", () => {
    const h = hashPassword("abcdefgh");
    expect(verifyPassword("abcdefgh", h)).toBe(true);
    expect(verifyPassword("otra-cosa", h)).toBe(false);
    const t = makeSession("u1", 1000);
    expect(readSession(t, 2000)).toBe("u1");
    expect(readSession(t.slice(0, -2) + "xx", 2000)).toBeNull();
    expect(readSession(t, 1000 + 31 * 24 * 3600 * 1000)).toBeNull();
  });
});

describe("registro y acceso", () => {
  it("registra, evita duplicados y exige 8 caracteres", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    expect(a.role).toBe("gm");
    await expect(reg(s, "ana@casa.test")).rejects.toMatchObject({ code: "email_en_uso" });
    await expect(register(s, { email: "b@casa.test", name: "B", password: "corta" })).rejects.toMatchObject({ code: "password_corta" });
  });
  it("el correo del superadmin crea el superadmin, aun con el registro cerrado", async () => {
    const s = newMemoryStore();
    await s.setSettings({ ...DEFAULT_SETTINGS, signupsOpen: false });
    expect((await reg(s, "root@casa.test")).role).toBe("super");
  });
  it("registro cerrado: solo con invitación", async () => {
    const s = newMemoryStore();
    await s.setSettings({ ...DEFAULT_SETTINGS, signupsOpen: false });
    await expect(reg(s, "x@casa.test")).rejects.toMatchObject({ code: "registro_cerrado" });
    await s.addInvite("x@casa.test");
    await expect(reg(s, "x@casa.test")).resolves.toBeTruthy();
    expect(await s.listInvites()).toEqual([]);
  });
  it("login: mismo error si no existe o la clave falla; bloqueada no entra", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    await expect(login(s, { email: "no@casa.test", password: "contraseña-larga" })).rejects.toMatchObject({ code: "credenciales" });
    await expect(login(s, { email: "ana@casa.test", password: "mal-mal-mal" })).rejects.toMatchObject({ code: "credenciales" });
    await s.updateAccount({ ...a, status: "blocked" });
    await expect(login(s, { email: "ana@casa.test", password: "contraseña-larga" })).rejects.toMatchObject({ code: "cuenta_bloqueada" });
  });
});

describe("salas de un Game Master", () => {
  it("límite de salas activas por GM, configurable", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    await s.setSettings({ ...DEFAULT_SETTINGS, maxRoomsPerGm: 2 });
    await createRoom(s, Date.now(), { owner: a });
    await createRoom(s, Date.now(), { owner: a });
    await expect(createRoom(s, Date.now(), { owner: a })).rejects.toMatchObject({ code: "limite_salas" });
    const b = await reg(s, "bea@casa.test");
    await expect(createRoom(s, Date.now(), { owner: b })).resolves.toBeTruthy();
  });
  it("creación desactivada", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    await s.setSettings({ ...DEFAULT_SETTINGS, creationEnabled: false });
    await expect(createRoom(s, Date.now(), { owner: a })).rejects.toMatchObject({ code: "creacion_desactivada" });
  });
  it("las salas caducadas se purgan al crear y no cuentan para el límite", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    await s.setSettings({ ...DEFAULT_SETTINGS, maxRoomsPerGm: 1 });
    const t0 = 1_000_000;
    await createRoom(s, t0, { owner: a });
    await expect(createRoom(s, t0 + 3600_000, { owner: a })).rejects.toMatchObject({ code: "limite_salas" });
    await expect(createRoom(s, t0 + 25 * 3600_000, { owner: a })).resolves.toBeTruthy();
  });
  it("la configuración del asistente se guarda en la sala", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    const { code } = await createRoom(s, Date.now(), { owner: a, config: { turnSeconds: 90, size: "4x4" } });
    expect((await s.get(code))!.game.config).toMatchObject({ turnSeconds: 90, size: "4x4" });
  });
  it("solo el dueño es anfitrión; solo él (o el superadmin) saca el token de la tele", async () => {
    const s = newMemoryStore();
    const a = await reg(s, "ana@casa.test");
    const b = await reg(s, "bea@casa.test");
    const root = await reg(s, "root@casa.test");
    const { code, screenToken } = await createRoom(s, Date.now(), { owner: a });
    const primero = await join(s, code, { name: "Pepe", team: "r", role: "jefe", avatar: av }, Date.now(), {});
    const dueno = await join(s, code, { name: "Ana", team: "b", role: "jefe", avatar: av }, Date.now(), { accountId: a.id });
    const room = (await s.get(code))!;
    expect(room.players.find((p) => p.id === primero.playerId)!.host).toBe(false);
    expect(room.players.find((p) => p.id === dueno.playerId)!.host).toBe(true);
    await expect(act(s, code, primero.token, { type: "start" })).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(screenTokenFor(s, code, a)).resolves.toBe(screenToken);
    await expect(screenTokenFor(s, code, b)).rejects.toMatchObject({ code: "no_autorizado" });
    await expect(screenTokenFor(s, code, root)).resolves.toBe(screenToken);
  });
  it("el máximo de jugadores sale de los ajustes", async () => {
    const s = newMemoryStore();
    const { code } = await createRoom(s);
    await join(s, code, { name: "A", team: "r", role: "jugador", avatar: av }, Date.now(), { maxPlayers: 1 });
    await expect(join(s, code, { name: "B", team: "r", role: "jugador", avatar: av }, Date.now(), { maxPlayers: 1 })).rejects.toMatchObject({ code: "sala_llena" });
  });
});

describe("superadmin", () => {
  it("borrar un usuario borra sus salas; no se puede borrar al superadmin ni a uno mismo", async () => {
    const s = newMemoryStore();
    const root = await reg(s, "root@casa.test");
    const a = await reg(s, "ana@casa.test");
    const { code } = await createRoom(s, Date.now(), { owner: a });
    await expect(adminDeleteUser(s, root, root.id)).rejects.toMatchObject({ code: "no_se_puede" });
    await adminDeleteUser(s, root, a.id);
    expect(await s.get(code)).toBeNull();
    expect(await s.getAccount(a.id)).toBeNull();
  });
});
