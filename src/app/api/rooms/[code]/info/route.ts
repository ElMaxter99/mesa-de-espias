import { AppError } from "@/lib/server/errors";
import { fail, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

/** Dato público mínimo para la pantalla de entrada: si la sala existe y de qué modo es. Sin jugadores ni claves. */
export async function GET(req: Request, { params }: Ctx) {
  try {
    limit(req, "info-sala", 120);
    const code = (await params).code.toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) throw new AppError("sala_no_existe");
    const room = await getStore().get(code);
    if (!room) throw new AppError("sala_no_existe");
    return ok({ mode: room.coop ? "coop" : "teams" });
  } catch (e) {
    return fail(e);
  }
}
