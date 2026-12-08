import { adminPurge, adminRooms } from "@/lib/server/accounts";
import { requireSuper } from "@/lib/server/auth";
import { AppError } from "@/lib/server/errors";
import { assertSameOrigin, fail, jsonBody, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function GET(req: Request) {
  try {
    limit(req, "admin", 120);
    const store = getStore();
    await requireSuper(store, req);
    return ok({ rooms: await adminRooms(store) });
  } catch (e) {
    return fail(e);
  }
}

/** { type: "delete", code } o { type: "purge" } (borra las salas caducadas). */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "admin-w", 60);
    const store = getStore();
    await requireSuper(store, req);
    const b = (await jsonBody(req)) as { type?: string; code?: string };
    if (b.type === "purge") return ok({ purged: await adminPurge(store) });
    if (b.type === "delete" && typeof b.code === "string") {
      if (!(await store.deleteRoom(b.code.toUpperCase()))) throw new AppError("sala_no_existe");
      return ok({ ok: true });
    }
    throw new AppError("datos_invalidos");
  } catch (e) {
    return fail(e);
  }
}
