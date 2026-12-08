import { adminOverview } from "@/lib/server/accounts";
import { requireSuper } from "@/lib/server/auth";
import { fail, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function GET(req: Request) {
  try {
    limit(req, "admin", 120);
    const store = getStore();
    await requireSuper(store, req);
    return ok(await adminOverview(store));
  } catch (e) {
    return fail(e);
  }
}
