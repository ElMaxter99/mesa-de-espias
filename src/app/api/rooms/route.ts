import { assertSameOrigin, fail, limit, ok } from "@/lib/server/http";
import { createRoom } from "@/lib/server/service";
import { getStore } from "@/lib/server/store";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    limit(req, "crear", 10);
    return ok(await createRoom(getStore()));
  } catch (e) {
    return fail(e);
  }
}
