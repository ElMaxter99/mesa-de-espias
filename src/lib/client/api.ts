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

export const createRoom = () => call<{ code: string; screenToken: string }>("/api/rooms", { method: "POST", body: "{}" });
export const getRoom = (code: string, token: string) => call<RoomView>(`/api/rooms/${code}`, { token });
export const joinRoom = (code: string, input: JoinInput) =>
  call<{ token: string; playerId: string }>(`/api/rooms/${code}/join`, { method: "POST", body: JSON.stringify(input) });
export const actRoom = (code: string, token: string, a: Act) =>
  call<{ ok: true }>(`/api/rooms/${code}/act`, { method: "POST", token, body: JSON.stringify(a) });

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
