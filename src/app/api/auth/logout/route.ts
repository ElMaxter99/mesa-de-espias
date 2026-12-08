import { clearCookie } from "@/lib/server/auth";
import { assertSameOrigin, fail, ok } from "@/lib/server/http";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    return ok({ ok: true }, { headers: { "Set-Cookie": clearCookie() } });
  } catch (e) {
    return fail(e);
  }
}
