import type { Room, RoomStore } from "./types";

const TTL = 24 * 3600 * 1000;
const g = globalThis as unknown as { __rooms?: Map<string, Room> };
const rooms = (g.__rooms ??= new Map<string, Room>());

/** Almacén en memoria: solo para desarrollo y tests. No sirve en Vercel (cada instancia tendría su copia). */
export const memoryStore: RoomStore = {
  async get(code) {
    const r = rooms.get(code);
    return r ? structuredClone(r) : null;
  },
  async create(room) {
    for (const [c, r] of rooms) if (Date.now() - r.updatedAt > TTL) rooms.delete(c);
    if (rooms.has(room.code)) return false;
    rooms.set(room.code, structuredClone(room));
    return true;
  },
  async update(room, expected) {
    const cur = rooms.get(room.code);
    if (!cur || cur.version !== expected) return false;
    rooms.set(room.code, structuredClone({ ...room, version: expected + 1 }));
    return true;
  },
};

export function newMemoryStore(): RoomStore {
  const m = new Map<string, Room>();
  return {
    async get(code) {
      const r = m.get(code);
      return r ? structuredClone(r) : null;
    },
    async create(room) {
      if (m.has(room.code)) return false;
      m.set(room.code, structuredClone(room));
      return true;
    },
    async update(room, expected) {
      const cur = m.get(room.code);
      if (!cur || cur.version !== expected) return false;
      m.set(room.code, structuredClone({ ...room, version: expected + 1 }));
      return true;
    },
  };
}
