import type { AvatarConfig } from "@/lib/avatar/config";
import type { Game, Team } from "@/lib/rules/types";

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
}

export interface Room {
  code: string;
  version: number;
  updatedAt: number;
  /** Token de la tele: solo puede leer la vista pública, nunca la clave. */
  screenToken: string;
  players: Player[];
  game: Game;
}

export interface RoomStore {
  get(code: string): Promise<Room | null>;
  create(room: Room): Promise<boolean>;
  /** Escribe solo si la versión guardada es `expected`; devuelve false si hubo conflicto. */
  update(room: Room, expected: number): Promise<boolean>;
}
