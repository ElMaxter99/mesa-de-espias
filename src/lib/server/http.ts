import { NextResponse } from "next/server";
import { AppError, toAppError } from "./errors";

/** Respuesta JSON con el error traducido al español y su estado HTTP. */
export function fail(e: unknown) {
  const err = toAppError(e);
  if (err.code === "interno") console.error(e);
  return NextResponse.json({ error: err.code, message: err.message }, { status: err.status, headers: { "Cache-Control": "no-store" } });
}

export function ok(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, { ...init, headers: { "Cache-Control": "no-store", ...(init?.headers ?? {}) } });
}

/** Rechaza peticiones de escritura que no vengan de la propia web. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin) return; // peticiones sin Origin (curl, tests): la autoridad es el token
  try {
    if (new URL(origin).host !== host) throw new AppError("origen");
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError("origen");
  }
}

const hits = new Map<string, number[]>();

/** Límite sencillo en memoria por clave (IP y ruta). Es de mejor esfuerzo en serverless. */
export function limit(req: Request, name: string, max: number, windowMs = 60_000) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `${name}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) throw new AppError("demasiadas");
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
}

export const tokenOf = (req: Request) => req.headers.get("x-token");

export async function jsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError("datos_invalidos");
  }
}
