import { remaining } from "@/lib/rules/board";
import { DEFAULT_CONFIG, newGame, reduce } from "@/lib/rules/reducer";
import type { Card, Game, Key, Team } from "@/lib/rules/types";
import type { AvatarConfig } from "@/lib/avatar/config";
import { AppError, toAppError } from "./errors";
import type { Act, JoinInput } from "./schemas";
import type { Account, GameConfigInput, Player, Room, RoomStore, Store } from "./types";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin I, L, O, 0, 1 para no confundir a 3 m
export const MAX_PLAYERS = 24;

const token = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
const code4 = () =>
  Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

export async function createRoom(
  store: RoomStore,
  now = Date.now(),
  opts: { owner?: Account; config?: GameConfigInput; store?: Store } = {},
): Promise<{ code: string; screenToken: string }> {
  const owner = opts.owner;
  if (owner) {
    const full = opts.store ?? (store as Store);
    if (owner.status === "blocked") throw new AppError("cuenta_bloqueada");
    const settings = await full.getSettings();
    if (!settings.creationEnabled && owner.role !== "super") throw new AppError("creacion_desactivada");
    await full.purgeRooms(now - settings.roomTtlHours * 3600 * 1000);
    const mine = (await full.listRooms()).filter((r) => r.ownerId === owner.id).length;
    if (owner.role !== "super" && mine >= settings.maxRoomsPerGm) throw new AppError("limite_salas");
  }
  for (let i = 0; i < 20; i++) {
    const room: Room = {
      code: code4(),
      version: 1,
      updatedAt: now,
      screenToken: token(),
      players: [],
      game: newGame({ ...DEFAULT_CONFIG, ...(opts.config ?? {}) }),
      ...(owner ? { ownerId: owner.id } : {}),
    };
    if (await store.create(room)) return { code: room.code, screenToken: room.screenToken };
  }
  throw new AppError("interno");
}

/** Token de la tele de una sala, solo para su dueño (o el superadmin). */
export async function screenTokenFor(store: RoomStore, code: string, owner: Account): Promise<string> {
  const room = await store.get(code);
  if (!room) throw new AppError("sala_no_existe");
  if (room.ownerId !== owner.id && owner.role !== "super") throw new AppError("no_autorizado");
  return room.screenToken;
}

/** Lee, aplica un cambio y guarda con control de versión; reintenta si otra petición escribió a la vez. */
async function mutate<T>(store: RoomStore, code: string, fn: (r: Room) => T, now: number): Promise<{ room: Room; out: T }> {
  for (let i = 0; i < 5; i++) {
    const room = await store.get(code);
    if (!room) throw new AppError("sala_no_existe");
    const expected = room.version;
    let out: T;
    try {
      out = fn(room);
    } catch (e) {
      throw toAppError(e);
    }
    room.updatedAt = now;
    if (await store.update(room, expected)) return { room: { ...room, version: expected + 1 }, out };
  }
  throw new AppError("conflicto");
}

export async function join(store: RoomStore, code: string, input: JoinInput, now = Date.now(), ctx: { accountId?: string; maxPlayers?: number } = {}) {
  const { out } = await mutate(
    store,
    code,
    (room) => {
      if (room.players.length >= (ctx.maxPlayers ?? MAX_PLAYERS)) throw new AppError("sala_llena");
      if (input.role === "jefe" && room.players.some((p) => p.team === input.team && p.role === "jefe")) {
        throw new AppError("jefe_ocupado");
      }
      const player: Player = {
        id: crypto.randomUUID().slice(0, 8),
        token: token(),
        name: input.name,
        team: input.team,
        role: input.role,
        host: room.ownerId ? ctx.accountId === room.ownerId : room.players.length === 0,
        avatar: { ...input.avatar, team: input.team === "r" ? "red" : "blue" } as AvatarConfig,
      };
      room.players.push(player);
      return player;
    },
    now,
  );
  return { token: out.token, playerId: out.id };
}

type Viewer = { kind: "screen" } | { kind: "player"; player: Player };

function who(room: Room, tk: string | null): Viewer {
  if (!tk) throw new AppError("no_autorizado");
  if (tk === room.screenToken) return { kind: "screen" };
  const p = room.players.find((x) => x.token === tk);
  if (!p) throw new AppError("no_autorizado");
  return { kind: "player", player: p };
}

function needPlayer(v: Viewer): Player {
  if (v.kind !== "player") throw new AppError("no_autorizado");
  return v.player;
}

/** Quien puede llevar el turno: el jefe del equipo en turno, o quien lleva la partida. */
function canDrive(p: Player, g: Game): boolean {
  return p.host || (p.role === "jefe" && p.team === g.turn);
}

export async function act(store: RoomStore, code: string, tk: string | null, a: Act, now = Date.now(), seed = Math.floor(Math.random() * 2 ** 31)) {
  return mutate(
    store,
    code,
    (room) => {
      const v = who(room, tk);
      const p = needPlayer(v);
      let ticked = false;
      // El reloj es de hora absoluta: si el turno venció, se pasa antes de autorizar nada.
      if (room.game.phase === "playing" && room.game.turnEnd !== null && now >= room.game.turnEnd) {
        room.game = reduce(room.game, { type: "tick", now });
        ticked = true;
      }
      const g = room.game;
      const hostOnly = () => {
        if (!p.host) throw new AppError("no_autorizado");
      };
      switch (a.type) {
        case "config": {
          hostOnly();
          if (g.phase === "playing") throw new AppError("ya_empezada");
          room.game = { ...g, config: a.config };
          return;
        }
        case "start":
        case "restart": {
          hostOnly();
          if (a.type === "start" && g.phase !== "lobby") throw new AppError("ya_empezada");
          const hasJefe = (t: Team) => room.players.some((x) => x.team === t && x.role === "jefe");
          if (!hasJefe("r") || !hasJefe("b")) throw new AppError("faltan_jefes");
          room.game = reduce(newGame(g.config), { type: "start", seed, now });
          return;
        }
        case "giveClue":
          if (!canDrive(p, g)) throw new AppError("no_autorizado");
          room.game = reduce(g, { type: "giveClue", word: a.word, n: a.n, now });
          return;
        case "reveal":
          if (!canDrive(p, g)) throw new AppError("no_autorizado");
          room.game = reduce(g, { type: "reveal", index: a.index, now });
          return;
        case "pass":
          if (!canDrive(p, g)) throw new AppError("no_autorizado");
          if (ticked) return; // el turno ya venció y pasó solo: no saltar también el del rival
          room.game = reduce(g, { type: "pass", now });
          return;
        case "undo":
          hostOnly();
          room.game = reduce(g, { type: "undo", now });
          return;
        case "setRole": {
          hostOnly();
          const t = room.players.find((x) => x.id === a.playerId);
          if (!t) throw new AppError("datos_invalidos");
          if (a.role === "jefe" && room.players.some((x) => x.id !== t.id && x.team === a.team && x.role === "jefe")) {
            throw new AppError("jefe_ocupado");
          }
          t.team = a.team;
          t.role = a.role;
          t.avatar = { ...t.avatar, team: a.team === "r" ? "red" : "blue" } as AvatarConfig;
          return;
        }
        case "avatar":
          p.avatar = { ...a.avatar, team: p.team === "r" ? "red" : "blue" } as AvatarConfig;
          return;
      }
    },
    now,
  );
}

export interface PublicCard {
  i: number;
  kind: "w" | "p";
  text: string;
  img?: string;
  revealed: boolean;
  /** Solo para jefes (o con la partida terminada) y cartas ya reveladas. */
  key?: Key;
}

export interface RoomView {
  code: string;
  version: number;
  now: number;
  you: { kind: "screen" } | { kind: "player"; id: string; name: string; team: Team; role: "jefe" | "jugador"; host: boolean };
  players: Pick<Player, "id" | "name" | "team" | "role" | "host" | "avatar">[];
  game: {
    phase: Game["phase"];
    config: Game["config"];
    cards: PublicCard[];
    start: Team;
    turn: Team;
    clue: Game["clue"];
    guesses: Game["guesses"];
    over: Game["over"];
    turnEnd: Game["turnEnd"];
    left: { r: number; b: number };
    canUndo: boolean;
  };
}

/** Vista filtrada: la tele y los jugadores no reciben el color de las cartas sin revelar; los jefes sí. */
export function viewFor(room: Room, tk: string | null, now = Date.now()): RoomView {
  const v = who(room, tk);
  const g = room.game;
  const seeKey = g.phase === "over" || (v.kind === "player" && v.player.role === "jefe");
  const cards: PublicCard[] = g.cards.map((c: Card) => {
    const pc: PublicCard = { i: c.i, kind: c.kind, text: c.text, revealed: c.revealed };
    if (c.img) pc.img = c.img;
    if (c.revealed || seeKey) pc.key = c.key;
    return pc;
  });
  return {
    code: room.code,
    version: room.version,
    now,
    you:
      v.kind === "screen"
        ? { kind: "screen" }
        : { kind: "player", id: v.player.id, name: v.player.name, team: v.player.team, role: v.player.role, host: v.player.host },
    players: room.players.map(({ id, name, team, role, host, avatar }) => ({ id, name, team, role, host, avatar })),
    game: {
      phase: g.phase,
      config: g.config,
      cards,
      start: g.start,
      turn: g.turn,
      clue: g.clue,
      guesses: g.guesses,
      over: g.over,
      turnEnd: g.turnEnd,
      left: { r: remaining(g.cards, "r"), b: remaining(g.cards, "b") },
      canUndo: g.undo.length > 0,
    },
  };
}

/** Lee la sala para un visor; si el turno ha vencido, lo pasa y guarda (el reloj es de hora absoluta). */
export async function read(store: RoomStore, code: string, tk: string | null, now = Date.now()): Promise<RoomView> {
  let room = await store.get(code);
  if (!room) throw new AppError("sala_no_existe");
  who(room, tk);
  const g = room.game;
  if (g.phase === "playing" && g.turnEnd !== null && now >= g.turnEnd) {
    room = (await mutate(store, code, (r) => void (r.game = reduce(r.game, { type: "tick", now })), now)).room;
  }
  return viewFor(room, tk, now);
}
