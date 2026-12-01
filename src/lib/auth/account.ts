import { getSession } from "@/lib/auth/helpers";

/** Any signed-in user. Returns null when there is no session. */
export async function getAccountUser() {
  const session = await getSession();
  return session?.user ?? null; // ← ADJUST if your getSession shape differs
}