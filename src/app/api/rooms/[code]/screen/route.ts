import { assertSameOrigin, fail, limit, ok } from "@/lib/server/http";
import { screenByCode } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

type Ctx = { params: Promise<{ code: string }> };

/** «Soy la tele» con el código de sala: entrega solo el token de la vista pública (nunca la clave). */
export async function POST(req: Request, { params }: Ctx) {
  try {
    assertSameOrigin(req);
    limit(req, "tele-codigo", 20);
    const { code } = await params;
    return ok({ screenToken: await screenByCode(getStore(), code.toUpperCase()) });
  } catch (e) {
    return fail(e);
  }
}
