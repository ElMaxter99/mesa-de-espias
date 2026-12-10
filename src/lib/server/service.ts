import { remaining } from "@/lib/rules/board";
import { COOP_DEFAULT, COOP_TOTAL, greensFound, newCoop, reduceCoop, type CoopCard, type CoopConfig, type CoopGame, type CoopKey, type Face } from "@/lib/rules/coop";
import { DEFAULT_CONFIG, newGame, reduce } from "@/lib/rules/reducer";
import type { Card, Game, Key, Team } from "@/lib/rules/types";
import type { AvatarConfig } from "@/lib/avatar/config";
import { AppError, toAppError } from "./errors";
import type { Act, JoinInput } from "./schemas";
import { phaseOf, type Account, type GameConfigInput, type Pairing, type Player, type Room, type RoomStore, type Store } from "./types";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin I, L, O, 0, 1 para no confundir a 3 m
export const MAX_PLAYERS = 24;
/** Sin aviso del móvil durante este tiempo el jugador aparece como «Desconectado» (como en Subasta Salvaje). */
export const PRESENCE_MS = 40_000;
const norm = (n: string) => n.trim().toLowerCase();
const active = (room: Room) => room.players.filter((x) => !x.retired);
const jefeOf = (room: Room, t: Team, except?: string) => active(room).some((x) => x.id !== except && x.team === t && x.role === "jefe");

const token = () => crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
const code4 = () =>
  Array.from({ length: 4 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

export async function createRoom(
  store: RoomStore,
  now = Date.now(),
  opts: { owner?: Account; config?: GameConfigInput; coop?: Partial<CoopConfig>; store?: Store } = {},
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
      ...(opts.coop ? { coop: newCoop({ ...COOP_DEFAULT, ...opts.coop }) } : {}),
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
      const owner = !!room.ownerId && ctx.accountId === room.ownerId;
      if (room.closed && !owner) throw new AppError("altas_cerradas");
      if (active(room).length >= Math.min(room.maxPlayers ?? MAX_PLAYERS, ctx.maxPlayers ?? MAX_PLAYERS)) throw new AppError("sala_llena");
      if (room.players.some((x) => norm(x.name) === norm(input.name))) throw new AppError("nombre_repetido");
      if (input.role === "jefe" && jefeOf(room, input.team)) throw new AppError("jefe_ocupado");
      const player: Player = {
        id: crypto.randomUUID().slice(0, 8),
        token: token(),
        name: input.name,
        team: input.team,
        role: input.role,
        host: room.ownerId ? ctx.accountId === room.ownerId : room.players.length === 0,
        avatar: { ...input.avatar, team: input.team === "r" ? "red" : "blue" } as AvatarConfig,
        lastSeen: now,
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

export async function act(store: RoomStore, code: string, tk: string | null, a: Act, now = Date.now(), seed = Math.floor(Math.random() * 2 ** 31), ctx: { maxPlayers?: number } = {}) {
  return mutate(
    store,
    code,
    (room) => {
      const v = who(room, tk);
      const p = needPlayer(v);
      if (actPlayers(room, p, a, now, ctx)) return;
      if (p.retired) throw new AppError("retirado");
      if (room.coop) {
        if (a.type !== "setRole" && a.type !== "avatar") {
          actCoop(room, p, a, now, seed);
          return;
        }
      } else if (a.type === "coopConfig") {
        throw new AppError("no_se_puede");
      }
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
          if (g.config.physical) {
            // Tablero físico: no se reparte tablero; «restart» vuelve a pedir la carta clave (nueva ronda) y «start» no existe.
            if (a.type === "start") throw new AppError("no_se_puede");
            room.game = newGame(g.config);
            return;
          }
          if (!jefeOf(room, "r") || !jefeOf(room, "b")) throw new AppError("faltan_jefes");
          room.game = reduce(newGame(g.config), { type: "start", seed, now });
          return;
        }
        case "startKey":
          hostOnly();
          room.game = reduce(g, { type: "startKey", key: a.key, start: a.start, now });
          return;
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
          if (a.role === "jefe" && jefeOf(room, a.team, t.id)) throw new AppError("jefe_ocupado");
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

/**
 * Acciones de jugadores que valen en cualquier modo: perfil propio, salir, presencia y control del anfitrión
 * (retirar, restaurar, expulsar, cerrar altas). Devuelve true si la acción era de este tipo.
 */
function actPlayers(room: Room, p: Player, a: Act, now: number, ctx: { maxPlayers?: number }): boolean {
  const phase = phaseOf(room);
  const target = (id: string) => {
    if (!p.host) throw new AppError("no_autorizado");
    const t = room.players.find((x) => x.id === id);
    if (!t) throw new AppError("datos_invalidos");
    if (t.id === p.id) throw new AppError("no_se_puede");
    return t;
  };
  switch (a.type) {
    case "ping":
      p.lastSeen = now;
      return true;
    case "leave":
      room.players = room.players.filter((x) => x.id !== p.id);
      // Sin cuenta dueña, el anfitrión es quien entró primero: si se va, pasa al siguiente.
      if (p.host && !room.ownerId && room.players[0]) room.players[0].host = true;
      return true;
    case "profile": {
      if (p.retired) throw new AppError("retirado");
      if (room.players.some((x) => x.id !== p.id && norm(x.name) === norm(a.name))) throw new AppError("nombre_repetido");
      p.name = a.name;
      p.avatar = { ...a.avatar, team: p.team === "r" ? "red" : "blue" } as AvatarConfig;
      return true;
    }
    case "selfRole": {
      if (p.retired) throw new AppError("retirado");
      if (phase !== "lobby") throw new AppError("ya_empezada");
      if (a.role === "jefe" && jefeOf(room, a.team, p.id)) throw new AppError("jefe_ocupado");
      p.team = a.team;
      p.role = a.role;
      p.avatar = { ...p.avatar, team: a.team === "r" ? "red" : "blue" } as AvatarConfig;
      return true;
    }
    case "retire":
      target(a.playerId).retired = true;
      return true;
    case "restore": {
      const t = target(a.playerId);
      if (!t.retired) return true;
      if (active(room).length >= Math.min(room.maxPlayers ?? MAX_PLAYERS, ctx.maxPlayers ?? MAX_PLAYERS)) throw new AppError("sala_llena");
      t.retired = false;
      if (t.role === "jefe" && jefeOf(room, t.team, t.id)) t.role = "jugador"; // su cara ya tiene jefe: vuelve como apoyo
      return true;
    }
    case "kick":
      room.players = room.players.filter((x) => x.id !== target(a.playerId).id);
      return true;
    case "joinPolicy":
      if (!p.host) throw new AppError("no_autorizado");
      room.closed = a.closed;
      room.maxPlayers = a.maxPlayers;
      return true;
    default:
      return false;
  }
}

const faceOf = (p: Player): Face => (p.team === "r" ? "A" : "B");
const otherFace = (f: Face): Face => (f === "A" ? "B" : "A");

/** Acciones de una sala cooperativa: las reglas viven en `rules/coop`; aquí solo se autoriza quién puede cada cosa. */
function actCoop(room: Room, p: Player, a: Act, now: number, seed: number): void {
  let g: CoopGame = room.coop!;
  let ticked = false;
  if (g.phase === "playing" && !g.suddenDeath && g.turnEnd !== null && now >= g.turnEnd) {
    g = reduceCoop(g, { type: "tick", now });
    ticked = true;
  }
  const hostOnly = () => {
    if (!p.host) throw new AppError("no_autorizado");
  };
  const isJefe = p.role === "jefe";
  switch (a.type) {
    case "coopConfig":
      hostOnly();
      if (g.phase === "playing") throw new AppError("ya_empezada");
      room.coop = { ...g, config: a.config, turnsLeft: a.config.turns };
      return;
    case "start":
    case "restart": {
      hostOnly();
      if (a.type === "start" && g.phase !== "lobby") throw new AppError("ya_empezada");
      if (!jefeOf(room, "r") || !jefeOf(room, "b")) throw new AppError("faltan_jefes");
      room.coop = reduceCoop(newCoop(g.config), { type: "start", seed, now });
      return;
    }
    case "giveClue":
      if (!(p.host || (isJefe && faceOf(p) === g.giver))) throw new AppError("no_autorizado");
      room.coop = reduceCoop(g, { type: "giveClue", word: a.word, n: a.n, now });
      return;
    case "reveal": {
      // Juego normal: adivina el jefe de la otra cara. Muerte súbita: cualquier jefe, y la carta se juzga con la clave de su compañero.
      let face: Face | undefined = a.face;
      if (g.suddenDeath) {
        if (isJefe) face = otherFace(faceOf(p));
        else if (!p.host) throw new AppError("no_autorizado");
      } else if (!(p.host || (isJefe && faceOf(p) === otherFace(g.giver)))) {
        throw new AppError("no_autorizado");
      }
      room.coop = reduceCoop(g, { type: "reveal", index: a.index, now, face });
      return;
    }
    case "pass":
      if (!(p.host || isJefe)) throw new AppError("no_autorizado");
      if (ticked) {
        room.coop = g; // el turno ya venció y pasó solo
        return;
      }
      room.coop = reduceCoop(g, { type: "pass", now });
      return;
    default:
      throw new AppError("no_se_puede");
  }
}

export interface CoopCardView {
  i: number;
  kind: "w" | "p";
  text: string;
  img?: string;
  done: "g" | "k" | null;
  /** Caras con las que ya salió neutral. */
  neutral: Face[];
  /** Solo para el jefe: su propia clave. Con la partida terminada, las dos. */
  mine?: CoopKey;
  keys?: { A: CoopKey; B: CoopKey };
}

export interface CoopView {
  phase: CoopGame["phase"];
  config: CoopConfig;
  cards: CoopCardView[];
  turnsLeft: number;
  giver: Face;
  clue: CoopGame["clue"];
  guesses: CoopGame["guesses"];
  suddenDeath: boolean;
  over: CoopGame["over"];
  turnEnd: CoopGame["turnEnd"];
  found: number;
  total: number;
}

function coopView(g: CoopGame, v: Viewer): CoopView {
  const finished = g.phase === "over";
  const myFace = v.kind === "player" && v.player.role === "jefe" ? faceOf(v.player) : null;
  const cards: CoopCardView[] = g.cards.map((c: CoopCard) => {
    const pc: CoopCardView = { i: c.i, kind: c.kind ?? "w", text: c.text, done: c.done, neutral: c.neutral, ...(c.img ? { img: c.img } : {}) };
    if (finished) pc.keys = { A: c.keyA, B: c.keyB };
    else if (myFace) pc.mine = myFace === "A" ? c.keyA : c.keyB;
    return pc;
  });
  return {
    phase: g.phase,
    config: g.config,
    cards,
    turnsLeft: g.turnsLeft,
    giver: g.giver,
    clue: g.clue,
    guesses: g.guesses,
    suddenDeath: g.suddenDeath,
    over: g.over,
    turnEnd: g.turnEnd,
    found: greensFound(g.cards),
    total: COOP_TOTAL,
  };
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
  you: { kind: "screen" } | { kind: "player"; id: string; name: string; team: Team; role: "jefe" | "jugador"; host: boolean; retired: boolean };
  /** Solo los jugadores activos (los retirados van aparte, en `retired`). */
  players: (Pick<Player, "id" | "name" | "team" | "role" | "host" | "avatar"> & { online: boolean })[];
  retired: Pick<Player, "id" | "name" | "team" | "role" | "avatar">[];
  /** Política de altas de la sala. */
  policy: { closed: boolean; maxPlayers: number };
  /** Presente solo en salas cooperativas; entonces `game` no se usa. La tele nunca recibe claves. */
  coop?: CoopView;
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
        : { kind: "player", id: v.player.id, name: v.player.name, team: v.player.team, role: v.player.role, host: v.player.host, retired: !!v.player.retired },
    players: active(room).map(({ id, name, team, role, host, avatar, lastSeen }) => ({ id, name, team, role, host, avatar, online: now - (lastSeen ?? 0) < PRESENCE_MS })),
    retired: room.players.filter((x) => x.retired).map(({ id, name, team, role, avatar }) => ({ id, name, team, role, avatar })),
    policy: { closed: !!room.closed, maxPlayers: room.maxPlayers ?? MAX_PLAYERS },
    ...(room.coop ? { coop: coopView(room.coop, v) } : {}),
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
  const g = room.coop ?? room.game;
  if (g.phase === "playing" && g.turnEnd !== null && now >= g.turnEnd && !("suddenDeath" in g && g.suddenDeath)) {
    room = (
      await mutate(store, code, (r) => void (r.coop ? (r.coop = reduceCoop(r.coop, { type: "tick", now })) : (r.game = reduce(r.game, { type: "tick", now }))), now)
    ).room;
  }
  return viewFor(room, tk, now);
}

/* ---------- Vinculación de la tele ---------- */

export const PAIR_TTL_MS = 10 * 60 * 1000;

/** La tele pide un código corto y un secreto que solo ella conoce (para recoger el token al vincularse). */
export async function createPairing(store: Store, now = Date.now()): Promise<{ code: string; secret: string; expiresAt: number }> {
  for (let i = 0; i < 20; i++) {
    const p: Pairing = { code: code4(), secret: token(), expiresAt: now + PAIR_TTL_MS };
    if (await store.createPairing(p)) return { code: p.code, secret: p.secret, expiresAt: p.expiresAt };
  }
  throw new AppError("interno");
}

/** La tele pregunta si ya la han vinculado. El token se entrega una sola vez y la vinculación se borra. */
export async function pollPairing(store: Store, code: string, secret: string, now = Date.now()): Promise<{ status: "waiting"; expiresAt: number } | { status: "linked"; room: string; screenToken: string }> {
  const p = await store.getPairing(code);
  if (!p || p.secret !== secret) throw new AppError("vinculo_no_existe");
  if (p.expiresAt <= now) {
    await store.deletePairing(code);
    throw new AppError("vinculo_caducado");
  }
  if (!p.room || !p.screenToken) return { status: "waiting", expiresAt: p.expiresAt };
  await store.deletePairing(code);
  return { status: "linked", room: p.room, screenToken: p.screenToken };
}

/** El Game Master (dueño de la sala) liga la tele con su sala. */
export async function linkPairing(store: Store, code: string, roomCode: string, owner: Account, now = Date.now()): Promise<void> {
  const p = await store.getPairing(code);
  if (!p) throw new AppError("vinculo_no_existe");
  if (p.expiresAt <= now) throw new AppError("vinculo_caducado");
  const screenToken = await screenTokenFor(store, roomCode, owner);
  await store.updatePairing({ ...p, room: roomCode, screenToken });
}

/** Alternativa sin cuenta: quien conoce el código de sala ya podría unirse como jugador, así que solo se le da la vista pública. */
export async function screenByCode(store: RoomStore, code: string): Promise<string> {
  const room = await store.get(code);
  if (!room) throw new AppError("sala_no_existe");
  return room.screenToken;
}
