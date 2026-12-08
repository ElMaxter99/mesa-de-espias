import { requireAccount } from "@/lib/server/auth";
import { assertSameOrigin, fail, limit, ok } from "@/lib/server/http";
import { screenTokenFor } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

/** El dueño de la sala recupera el token de la tele para abrirla en otra pantalla. */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "tele", 30);
    const store = getStore();
    const acc = await requireAccount(store, req);
    const { code } = await params;
    return ok({ screenToken: await screenTokenFor(store, code.toUpperCase(), acc) });
  } catch (e) {
    return fail(e);
  }
}
