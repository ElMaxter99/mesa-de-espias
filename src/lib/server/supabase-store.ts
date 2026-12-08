import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Room, RoomStore } from "./types";

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  return (client ??= createClient(url, key, { auth: { persistSession: false } }));
}

/** Aviso a los clientes: solo lleva la versión, nunca el estado (la clave no viaja por Broadcast). Es de mejor esfuerzo: los clientes también sondean. */
async function notify(code: string, version: number) {
  try {
    const ch = db().channel(`room:${code}`);
    await ch.send({ type: "broadcast", event: "version", payload: { version } });
    await db().removeChannel(ch);
  } catch {
    /* sin Broadcast se sigue funcionando por sondeo */
  }
}

/** Almacén en Supabase (tabla `rooms`, ver supabase/migrations). Pendiente de probar contra un proyecto real. */
export const supabaseStore: RoomStore = {
  async get(code) {
    const { data, error } = await db().from("rooms").select("data, version").eq("code", code).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? ({ ...(data.data as Room), version: data.version as number } satisfies Room) : null;
  },
  async create(room) {
    const { error } = await db().from("rooms").insert({ code: room.code, data: room, version: room.version });
    if (error) {
      if (error.code === "23505") return false;
      throw new Error(error.message);
    }
    return true;
  },
  async update(room, expected) {
    const next = expected + 1;
    const { data, error } = await db()
      .from("rooms")
      .update({ data: { ...room, version: next }, version: next, updated_at: new Date().toISOString() })
      .eq("code", room.code)
      .eq("version", expected)
      .select("code");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return false;
    await notify(room.code, next);
    return true;
  },
};
