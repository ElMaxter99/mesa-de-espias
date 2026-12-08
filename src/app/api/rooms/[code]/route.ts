import { AppError } from "@/lib/server/errors";
import { requireAccount } from "@/lib/server/auth";
import { assertSameOrigin, fail, limit, ok, tokenOf } from "@/lib/server/http";
import { read } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

export async function GET(req: Request, { params }: Ctx) {
  try {
    limit(req, "leer", 1500);
    const { code } = await params;
    if (!/^[A-Z0-9]{4}$/.test(code.toUpperCase())) throw new AppError("sala_no_existe");
    return ok(await read(getStore(), code.toUpperCase(), tokenOf(req)));
  } catch (e) {
    return fail(e);
  }
}

/** Borra una sala: su dueño o el superadmin. */
export async function DELETE(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "borrar-sala", 30);
    const store = getStore();
    const acc = await requireAccount(store, req);
    const code = (await params).code.toUpperCase();
    const room = await store.get(code);
    if (!room) throw new AppError("sala_no_existe");
    if (room.ownerId !== acc.id && acc.role !== "super") throw new AppError("no_autorizado");
    await store.deleteRoom(code);
    return ok({ ok: true });
  } catch (e) {
    return fail(e);
  }
}
