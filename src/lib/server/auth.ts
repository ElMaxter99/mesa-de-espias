import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "node:crypto";
import { AppError } from "./errors";
import type { Account, Store } from "./types";

const COOKIE = "mde_session";
const MAX_AGE = 30 * 24 * 3600;

export function superEmail(): string | null {
  const e = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  return e || null;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Falta SESSION_SECRET");
  return "dev-secret-no-usar-en-produccion";
}

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  const h = scryptSync(pw, salt, 64).toString("hex");
  return `scrypt$${salt}$${h}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [kind, salt, h] = stored.split("$");
  if (kind !== "scrypt" || !salt || !h) return false;
  const a = Buffer.from(h, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeSession(accountId: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ a: accountId, e: now + MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSession(value: string | undefined | null, now = Date.now()): string | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString()) as { a: string; e: number };
    return d.e > now ? d.a : null;
  } catch {
    return null;
  }
}

export function cookieValue(req: Request): string | null {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.get("cookie") ?? "");
  return m ? m[1] : null;
}

export function setCookie(value: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`;
}

export function clearCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function accountOf(store: Store, req: Request): Promise<Account | null> {
  const id = readSession(cookieValue(req));
  if (!id) return null;
  const acc = await store.getAccount(id);
  return acc && acc.status === "active" ? acc : null;
}

export async function requireAccount(store: Store, req: Request): Promise<Account> {
  const acc = await accountOf(store, req);
  if (!acc) throw new AppError("no_sesion");
  return acc;
}

/** Para no-superadmins responde 404, como si /admin no existiera. */
export async function requireSuper(store: Store, req: Request): Promise<Account> {
  const acc = await accountOf(store, req);
  if (!acc || acc.role !== "super") throw new AppError("no_encontrado");
  return acc;
}
