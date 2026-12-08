import { publicAccount } from "@/lib/server/accounts";
import { accountOf } from "@/lib/server/auth";
import { fail, limit, ok } from "@/lib/server/http";
import { getStore } from "@/lib/server/store";

export async function GET(req: Request) {
  try {
    limit(req, "me", 300);
    const store = getStore();
    const acc = await accountOf(store, req);
    const s = await store.getSettings();
    return ok({ account: acc ? publicAccount(acc) : null, signupsOpen: s.signupsOpen });
  } catch (e) {
    return fail(e);
  }
}
