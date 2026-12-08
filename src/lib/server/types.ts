import type { AvatarConfig } from "@/lib/avatar/config";
import type { CoopGame } from "@/lib/rules/coop";
import type { Game, Team } from "@/lib/rules/types";

export type GameConfigInput = Partial<Game["config"]>;

export type PlayerRole = "jefe" | "jugador";

export interface Player {
  id: string;
  token: string;
  name: string;
  team: Team;
  role: PlayerRole;
  /** El primer jugador en entrar lleva la partida: configura, empieza, reasigna y deshace. */
  host: boolean;
  avatar: AvatarConfig;
  /** Último aviso del móvil (ms epoch): sirve para mostrar «Desconectado». */
  lastSeen?: number;
  /** El anfitrión lo ha retirado: libera su hueco, pero puede restaurarlo. */
  retired?: boolean;
}

export interface Room {
  code: string;
  version: number;
  updatedAt: number;
  /** Token de la tele: solo puede leer la vista pública, nunca la clave. */
  /** Cuenta (Game Master) que creó la sala; las salas antiguas no la tienen. */
  ownerId?: string;
  screenToken: string;
  players: Player[];
  /** Altas cerradas: nadie nuevo entra aunque tenga el código. */
  closed?: boolean;
  /** Tope de jugadores de esta sala (nunca por encima del de los ajustes). */
  maxPlayers?: number;
  game: Game;
  /** Sala cooperativa: si existe, manda sobre `game`. Cara A = equipo «r», cara B = equipo «b». */
  coop?: CoopGame;
}

/** Fase de la sala, sea por equipos o cooperativa. */
export const phaseOf = (r: Room): Room["game"]["phase"] => (r.coop ?? r.game).phase;

export interface RoomStore {
  get(code: string): Promise<Room | null>;
  create(room: Room): Promise<boolean>;
  /** Escribe solo si la versión guardada es `expected`; devuelve false si hubo conflicto. */
  update(room: Room, expected: number): Promise<boolean>;
}

export type AccountRole = "gm" | "super";

export interface Account {
  id: string;
  email: string;
  name: string;
  passHash: string;
  role: AccountRole;
  status: "active" | "blocked";
  createdAt: number;
  lastLogin: number | null;
}

/** Ajustes que edita el superadmin en caliente (valores por defecto en DEFAULT_SETTINGS). */
export interface Settings {
  signupsOpen: boolean;
  creationEnabled: boolean;
  maxRoomsPerGm: number;
  maxPlayers: number;
  roomTtlHours: number;
}

export const DEFAULT_SETTINGS: Settings = {
  signupsOpen: true,
  creationEnabled: true,
  maxRoomsPerGm: 5,
  maxPlayers: 24,
  roomTtlHours: 24,
};

/** Vinculación de una tele: la tele crea el código, el Game Master lo liga a una de sus salas. */
export interface Pairing {
  code: string;
  secret: string;
  expiresAt: number;
  room?: string;
  screenToken?: string;
}

export interface RoomSummary {
  code: string;
  ownerId: string | null;
  phase: "lobby" | "playing" | "over";
  players: number;
  updatedAt: number;
}

/** Almacén completo: salas + cuentas + invitaciones + ajustes. */
export interface Store extends RoomStore {
  listRooms(): Promise<RoomSummary[]>;
  deleteRoom(code: string): Promise<boolean>;
  /** Borra las salas sin actividad desde `cutoff` (ms epoch). Devuelve cuántas. */
  purgeRooms(cutoff: number): Promise<number>;
  getAccount(id: string): Promise<Account | null>;
  getAccountByEmail(email: string): Promise<Account | null>;
  createAccount(a: Account): Promise<boolean>;
  updateAccount(a: Account): Promise<void>;
  listAccounts(): Promise<Account[]>;
  deleteAccount(id: string): Promise<void>;
  listInvites(): Promise<string[]>;
  addInvite(email: string): Promise<void>;
  removeInvite(email: string): Promise<void>;
  createPairing(p: Pairing): Promise<boolean>;
  getPairing(code: string): Promise<Pairing | null>;
  updatePairing(p: Pairing): Promise<void>;
  deletePairing(code: string): Promise<void>;
  getSettings(): Promise<Settings>;
  setSettings(s: Settings): Promise<void>;
}
