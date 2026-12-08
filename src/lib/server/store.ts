import { memoryStore } from "./memory-store";
import { supabaseStore } from "./supabase-store";
import type { RoomStore } from "./types";

/** Con credenciales de Supabase usa la base de datos; sin ellas, la memoria (solo desarrollo). */
export function getStore(): RoomStore {
  const hasSupabase = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!hasSupabase && process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_STORE !== "true") {
    throw new Error("Producción necesita Supabase: falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.");
  }
  return hasSupabase ? supabaseStore : memoryStore;
}

export const usingSupabase = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
