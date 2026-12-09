import { DEFAULT_SETTINGS, phaseOf, type Account, type Pairing, type Room, type RoomSummary, type Settings, type Store } from "./types";

interface Data {
  rooms: Map<string, Room>;
  accounts: Map<string, Account>;
  invites: Set<string>;
  pairings: Map<string, Pairing>;
  settings: Settings;
}

const summary = (r: Room): RoomSummary => ({
  code: r.code,
  ownerId: r.ownerId ?? null,
  phase: phaseOf(r),
  players: r.players.length,
  updatedAt: r.updatedAt,
});

function make(d: Data): Store {
  return {
    async get(code) {
      const r = d.rooms.get(code);
      return r ? structuredClone(r) : null;
    },
    async create(room) {
      if (d.rooms.has(room.code)) return false;
      d.rooms.set(room.code, structuredClone(room));
      return true;
    },
    async update(room, expected) {
      const cur = d.rooms.get(room.code);
      if (!cur || cur.version !== expected) return false;
      d.rooms.set(room.code, structuredClone({ ...room, version: expected + 1 }));
      return true;
    },
    async listRooms() {
      return [...d.rooms.values()].map(summary);
    },
    async deleteRoom(code) {
      return d.rooms.delete(code);
    },
    async purgeRooms(cutoff) {
      let n = 0;
      for (const [c, r] of d.rooms) if (r.updatedAt < cutoff) (d.rooms.delete(c), n++);
      return n;
    },
    async getAccount(id) {
      const a = d.accounts.get(id);
      return a ? structuredClone(a) : null;
    },
    async getAccountByEmail(email) {
      for (const a of d.accounts.values()) if (a.email === email) return structuredClone(a);
      return null;
    },
    async createAccount(a) {
      for (const x of d.accounts.values()) if (x.email === a.email) return false;
      d.accounts.set(a.id, structuredClone(a));
      return true;
    },
    async updateAccount(a) {
      d.accounts.set(a.id, structuredClone(a));
    },
    async listAccounts() {
      return [...d.accounts.values()].map((a) => structuredClone(a));
    },
    async deleteAccount(id) {
      d.accounts.delete(id);
    },
    async listInvites() {
      return [...d.invites];
    },
    async addInvite(email) {
      d.invites.add(email);
    },
    async removeInvite(email) {
      d.invites.delete(email);
    },
    async createPairing(p) {
      const cur = d.pairings.get(p.code);
      if (cur && cur.expiresAt > Date.now()) return false;
      d.pairings.set(p.code, structuredClone(p));
      return true;
    },
    async getPairing(code) {
      const p = d.pairings.get(code);
      return p ? structuredClone(p) : null;
    },
    async updatePairing(p) {
      d.pairings.set(p.code, structuredClone(p));
    },
    async deletePairing(code) {
      d.pairings.delete(code);
    },
    async getSettings() {
      return { ...d.settings };
    },
    async setSettings(s) {
      d.settings = { ...s };
    },
  };
}

const fresh = (): Data => ({ rooms: new Map(), accounts: new Map(), invites: new Set(), pairings: new Map(), settings: { ...DEFAULT_SETTINGS } });

const g = globalThis as unknown as { __mde?: Data };
/** Almacén en memoria: solo para desarrollo y tests. No sirve en Vercel (cada instancia tendría su copia). */
export const memoryStore: Store = make((g.__mde ??= fresh()));

export function newMemoryStore(): Store {
  return make(fresh());
}
