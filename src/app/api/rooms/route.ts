import { requireAccount } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { ConfigSchema, CoopConfigSchema } from "@/lib/server/schemas";
import { createRoom } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

/** Mis salas (del Game Master con sesión). */
export async function GET(req: Request) {
  try {
    limit(req, "mis-salas", 120);
    const store = getStore();
    const acc = await requireAccount(store, req);
    const [rooms, s] = await Promise.all([store.listRooms(), store.getSettings()]);
    return ok({ rooms: rooms.filter((r) => r.ownerId === acc.id), max: s.maxRoomsPerGm });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "crear", 10);
    const store = getStore();
    const acc = await requireAccount(store, req);
    const body = (await jsonBody(req)) as { config?: unknown; coop?: unknown };
    let coop;
    if (body?.coop !== undefined) {
      const p = CoopConfigSchema.safeParse(body.coop);
      if (!p.success) throw new AppError("datos_invalidos");
      coop = p.data;
    }
    let config;
    if (body?.config !== undefined) {
      const p = ConfigSchema.safeParse(body.config);
      if (!p.success) throw new AppError("datos_invalidos");
      config = p.data;
    }
    return ok(await createRoom(store, Date.now(), { owner: acc, config, coop, store }));
  } catch (e) {
    return fail(e);
  }
}
