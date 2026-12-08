import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError } from "./errors";
import { hashPassword, superEmail, verifyPassword } from "./auth";
import type { Account, Settings, Store } from "./types";

const Email = z.string().trim().toLowerCase().email().max(120);

export const RegisterSchema = z.object({
  email: Email,
  name: z.string().trim().min(1).max(40),
  password: z.string().max(200),
});
export const LoginSchema = z.object({ email: Email, password: z.string().max(200) });
export const InviteSchema = z.object({ email: Email });
export const SettingsSchema = z.object({
  signupsOpen: z.boolean(),
  creationEnabled: z.boolean(),
  maxRoomsPerGm: z.number().int().min(1).max(50),
  maxPlayers: z.number().int().min(4).max(60),
  roomTtlHours: z.number().int().min(1).max(168),
});

export function publicAccount(a: Account) {
  return { id: a.id, email: a.email, name: a.name, role: a.role, status: a.status, createdAt: a.createdAt, lastLogin: a.lastLogin };
}

export async function register(store: Store, input: z.infer<typeof RegisterSchema>): Promise<Account> {
  if (input.password.length < 8) throw new AppError("password_corta");
  const settings = await store.getSettings();
  const isSuper = input.email === superEmail();
  if (!isSuper && !settings.signupsOpen) {
    const invites = await store.listInvites();
    if (!invites.includes(input.email)) throw new AppError("registro_cerrado");
  }
  const acc: Account = {
    id: randomUUID(),
    email: input.email,
    name: input.name,
    passHash: hashPassword(input.password),
    role: isSuper ? "super" : "gm",
    status: "active",
    createdAt: Date.now(),
    lastLogin: Date.now(),
  };
  if (!(await store.createAccount(acc))) throw new AppError("email_en_uso");
  await store.removeInvite(input.email);
  return acc;
}

export async function login(store: Store, input: z.infer<typeof LoginSchema>): Promise<Account> {
  const acc = await store.getAccountByEmail(input.email);
  if (!acc || !verifyPassword(input.password, acc.passHash)) throw new AppError("credenciales");
  if (acc.status === "blocked") throw new AppError("cuenta_bloqueada");
  acc.lastLogin = Date.now();
  await store.updateAccount(acc);
  return acc;
}

export async function adminOverview(store: Store) {
  const [accounts, rooms, settings] = await Promise.all([store.listAccounts(), store.listRooms(), store.getSettings()]);
  return {
    users: accounts.length,
    blocked: accounts.filter((a) => a.status === "blocked").length,
    rooms: rooms.length,
    playing: rooms.filter((r) => r.phase === "playing").length,
    settings,
  };
}

export async function adminUsers(store: Store) {
  const [accounts, rooms, invites] = await Promise.all([store.listAccounts(), store.listRooms(), store.listInvites()]);
  return {
    users: accounts.map((a) => ({ ...publicAccount(a), rooms: rooms.filter((r) => r.ownerId === a.id).length })),
    invites,
  };
}

export async function adminSetStatus(store: Store, actor: Account, id: string, status: "active" | "blocked") {
  const acc = await store.getAccount(id);
  if (!acc) throw new AppError("no_encontrado");
  if (acc.id === actor.id || acc.role === "super") throw new AppError("no_se_puede");
  acc.status = status;
  await store.updateAccount(acc);
}

/** Borra la cuenta y todas sus salas. */
export async function adminDeleteUser(store: Store, actor: Account, id: string) {
  const acc = await store.getAccount(id);
  if (!acc) throw new AppError("no_encontrado");
  if (acc.id === actor.id || acc.role === "super") throw new AppError("no_se_puede");
  const rooms = await store.listRooms();
  for (const r of rooms.filter((r) => r.ownerId === id)) await store.deleteRoom(r.code);
  await store.deleteAccount(id);
}

export async function adminRooms(store: Store) {
  const [rooms, accounts] = await Promise.all([store.listRooms(), store.listAccounts()]);
  const names = new Map(accounts.map((a) => [a.id, a.name]));
  return rooms.map((r) => ({ ...r, ownerName: r.ownerId ? names.get(r.ownerId) ?? "—" : "—" }));
}

export async function adminPurge(store: Store, now = Date.now()) {
  const s = await store.getSettings();
  return store.purgeRooms(now - s.roomTtlHours * 3600 * 1000);
}

export async function saveSettings(store: Store, s: Settings) {
  await store.setSettings(s);
  return s;
}
