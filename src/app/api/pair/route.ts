import { assertSameOrigin, fail, limit, ok } from "@/lib/server/http";
import { createPairing } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

/** La tele pide un código de vinculación (TV-xxxx) y un secreto para recoger su sala. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "vincular", 20);
    return ok(await createPairing(getStore()));
  } catch (e) {
    return fail(e);
  }
}
