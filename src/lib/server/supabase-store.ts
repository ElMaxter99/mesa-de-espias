import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_SETTINGS, phaseOf, type Account, type Pairing, type Room, type RoomSummary, type Settings, type Store } from "./types";

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  return (client ??= createClient(url, key, { auth: { persistSession: false } }));
}

const fail = (e: { message: string } | null) => {
  if (e) throw new Error(e.message);
};

/** Aviso a los clientes: solo lleva la versión, nunca el estado (la clave no viaja por Broadcast). Es de mejor esfuerzo: los clientes también sondean. */
async function notify(code: string, version: number) {
  try {
    const ch = db().channel(`room:${code}`);
    // El servidor no se suscribe: envía por REST de forma explícita (send() lo haría igual, pero queda obsoleto).
    await ch.httpSend("version", { version });
    await db().removeChannel(ch);
  } catch {
    /* sin Broadcast se sigue funcionando por sondeo */
  }
}

/** Almacén en Supabase (ver supabase/migrations). Pendiente de probar contra un proyecto real. */
export const supabaseStore: Store = {
  async get(code) {
    const { data, error } = await db().from("rooms").select("data, version").eq("code", code).maybeSingle();
    fail(error);
    return data ? ({ ...(data.data as Room), version: data.version as number } satisfies Room) : null;
  },
  async create(room) {
    const { error } = await db()
      .from("rooms")
      .insert({ code: room.code, data: room, version: room.version, owner_id: room.ownerId ?? null, phase: phaseOf(room), players: room.players.length });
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
      .update({ data: { ...room, version: next }, version: next, updated_at: new Date().toISOString(), phase: phaseOf(room), players: room.players.length })
      .eq("code", room.code)
      .eq("version", expected)
      .select("code");
    fail(error);
    if (!data || data.length === 0) return false;
    await notify(room.code, next);
    return true;
  },
  async listRooms() {
    const { data, error } = await db().from("rooms").select("code, owner_id, phase, players, updated_at").order("updated_at", { ascending: false }).limit(2000);
    fail(error);
    return (data ?? []).map(
      (r): RoomSummary => ({ code: r.code, ownerId: r.owner_id ?? null, phase: r.phase, players: r.players, updatedAt: new Date(r.updated_at).getTime() }),
    );
  },
  async deleteRoom(code) {
    const { data, error } = await db().from("rooms").delete().eq("code", code).select("code");
    fail(error);
    return (data ?? []).length > 0;
  },
  async purgeRooms(cutoff) {
    const { data, error } = await db().from("rooms").delete().lt("updated_at", new Date(cutoff).toISOString()).select("code");
    fail(error);
    return (data ?? []).length;
  },
  async getAccount(id) {
    const { data, error } = await db().from("accounts").select("data").eq("id", id).maybeSingle();
    fail(error);
    return (data?.data as Account) ?? null;
  },
  async getAccountByEmail(email) {
    const { data, error } = await db().from("accounts").select("data").eq("email", email).maybeSingle();
    fail(error);
    return (data?.data as Account) ?? null;
  },
  async createAccount(a) {
    const { error } = await db().from("accounts").insert({ id: a.id, email: a.email, data: a });
    if (error) {
      if (error.code === "23505") return false;
      throw new Error(error.message);
    }
    return true;
  },
  async updateAccount(a) {
    const { error } = await db().from("accounts").update({ data: a }).eq("id", a.id);
    fail(error);
  },
  async listAccounts() {
    const { data, error } = await db().from("accounts").select("data").order("created_at").limit(2000);
    fail(error);
    return (data ?? []).map((r) => r.data as Account);
  },
  async deleteAccount(id) {
    const { error } = await db().from("accounts").delete().eq("id", id);
    fail(error);
  },
  async listInvites() {
    const { data, error } = await db().from("invites").select("email").order("created_at");
    fail(error);
    return (data ?? []).map((r) => r.email as string);
  },
  async addInvite(email) {
    const { error } = await db().from("invites").upsert({ email });
    fail(error);
  },
  async removeInvite(email) {
    const { error } = await db().from("invites").delete().eq("email", email);
    fail(error);
  },
  async createPairing(p) {
    // Los códigos caducados se limpian aquí; el código es la clave primaria, así que un duplicado vivo falla.
    await db().from("pairings").delete().lt("expires_at", new Date().toISOString());
    const { error } = await db().from("pairings").insert({ code: p.code, data: p, expires_at: new Date(p.expiresAt).toISOString() });
    if (error?.code === "23505") return false;
    fail(error);
    return true;
  },
  async getPairing(code) {
    const { data, error } = await db().from("pairings").select("data").eq("code", code).maybeSingle();
    fail(error);
    return data ? (data.data as Pairing) : null;
  },
  async updatePairing(p) {
    const { error } = await db().from("pairings").update({ data: p }).eq("code", p.code);
    fail(error);
  },
  async deletePairing(code) {
    const { error } = await db().from("pairings").delete().eq("code", code);
    fail(error);
  },
  async getSettings() {
    const { data, error } = await db().from("app_settings").select("value").eq("key", "main").maybeSingle();
    fail(error);
    return { ...DEFAULT_SETTINGS, ...((data?.value as Partial<Settings>) ?? {}) };
  },
  async setSettings(s) {
    const { error } = await db().from("app_settings").upsert({ key: "main", value: s });
    fail(error);
  },
};
