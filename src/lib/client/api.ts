import type { RoomView } from "@/lib/server/service";
import type { Act, JoinInput } from "@/lib/server/schemas";

export type { RoomView };

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit & { token?: string | null }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { "content-type": "application/json", ...(init?.token ? { "x-token": init.token } : {}) },
    });
  } catch {
    throw new ApiError("red", "Sin conexión con el servidor. Reintentando…", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? "interno", body.message ?? "Algo ha fallado.", res.status);
  return body as T;
}

export interface Me { id: string; email: string; name: string; role: "gm" | "super"; status: string; createdAt: number; lastLogin: number | null }
export interface RoomRow { code: string; ownerId: string | null; phase: "lobby" | "playing" | "over"; players: number; updatedAt: number }
export interface Settings { signupsOpen: boolean; creationEnabled: boolean; maxRoomsPerGm: number; maxPlayers: number; roomTtlHours: number }

const send = (method: string, body?: unknown) => ({ method, body: body === undefined ? "{}" : JSON.stringify(body) });
export const getMe = () => call<{ account: Me | null; signupsOpen: boolean }>("/api/auth/me");
export const login = (email: string, password: string) => call<{ account: Me }>("/api/auth/login", send("POST", { email, password }));
export const registerAccount = (email: string, name: string, password: string) => call<{ account: Me }>("/api/auth/register", send("POST", { email, name, password }));
export const logout = () => call<{ ok: true }>("/api/auth/logout", send("POST"));
export const myRooms = () => call<{ rooms: RoomRow[]; max: number }>("/api/rooms");
export const createRoom = (config?: unknown) => call<{ code: string; screenToken: string }>("/api/rooms", send("POST", config ? { config } : {}));
export const createCoopRoom = (coop: unknown) => call<{ code: string; screenToken: string }>("/api/rooms", send("POST", { coop }));
export const deleteRoom = (code: string) => call<{ ok: true }>(`/api/rooms/${code}`, send("DELETE"));
export const teleToken = (code: string) => call<{ screenToken: string }>(`/api/rooms/${code}/tele`, send("POST"));
export const adminGet = <T,>(what: "overview" | "users" | "rooms" | "settings") => call<T>(`/api/admin/${what}`);
export const adminPost = (what: "users" | "rooms", body: unknown) => call<Record<string, unknown>>(`/api/admin/${what}`, send("POST", body));
export const adminSettings = (s: Settings) => call<Settings>("/api/admin/settings", send("PUT", s));
export const getRoom = (code: string, token: string) => call<RoomView>(`/api/rooms/${code}`, { token });
export const roomInfo = (code: string) => call<{ mode: "teams" | "coop"; physical?: boolean; owner?: boolean }>(`/api/rooms/${code}/info`);
export const joinRoom = (code: string, input: JoinInput) =>
  call<{ token: string; playerId: string }>(`/api/rooms/${code}/join`, { method: "POST", body: JSON.stringify(input) });
export const actRoom = (code: string, token: string, a: Act) =>
  call<{ ok: true }>(`/api/rooms/${code}/act`, { method: "POST", token, body: JSON.stringify(a) });

export const createPairing = () => call<{ code: string; secret: string; expiresAt: number }>("/api/pair", send("POST"));
export const pollPairing = (code: string, secret: string) =>
  call<{ status: "waiting"; expiresAt: number } | { status: "linked"; room: string; screenToken: string }>(`/api/pair/${code}`, { token: secret });
export const linkPairing = (code: string, room: string) => call<{ ok: true }>(`/api/pair/${code}`, send("POST", { room }));
export const screenByCode = (code: string) => call<{ screenToken: string }>(`/api/rooms/${code}/screen`, send("POST"));

const key = (kind: "tele" | "mando", code: string) => `mde:${kind}:${code}`;
export const saveToken = (kind: "tele" | "mando", code: string, token: string) => {
  try { localStorage.setItem(key(kind, code), token); } catch { /* modo privado: se pedirá de nuevo */ }
};
export const loadToken = (kind: "tele" | "mando", code: string): string | null => {
  try { return localStorage.getItem(key(kind, code)); } catch { return null; }
};
export const clearToken = (kind: "tele" | "mando", code: string) => {
  try { localStorage.removeItem(key(kind, code)); } catch { /* nada */ }
};
