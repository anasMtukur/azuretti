import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, exporterProfiles, buyerProfiles } from "@/db/schema";
import { getAccountUser } from "@/lib/auth/account";
import {
  profileKindForRole, exporterAccountSchema, buyerAccountSchema, basicAccountSchema,
} from "@/lib/account";

const db = getDb();
const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function PATCH(req: Request) {
  const user = await getAccountUser();
  if (!user) return bad("You are not signed in.", 401);

  const kind = profileKindForRole(user.role);
  const body = await req.json();

  try {
    if (kind === "exporter") {
      const p = exporterAccountSchema.safeParse(body);
      if (!p.success) return bad(p.error.issues[0].message);
      const { name, ...fields } = p.data;

      await db.transaction(async (tx) => {
        const updated = await tx
          .update(exporterProfiles)
          .set({ ...fields, updatedAt: new Date() })
          .where(eq(exporterProfiles.userId, user.id))
          .returning({ id: exporterProfiles.id });
        if (!updated.length) throw new Error("NO_PROFILE");
        await tx.update(users).set({ name, updatedAt: new Date() }).where(eq(users.id, user.id));
      });
    } else if (kind === "buyer") {
      const p = buyerAccountSchema.safeParse(body);
      if (!p.success) return bad(p.error.issues[0].message);
      const { name, ...fields } = p.data;

      await db.transaction(async (tx) => {
        const updated = await tx
          .update(buyerProfiles)
          .set({ ...fields, updatedAt: new Date() })
          .where(eq(buyerProfiles.userId, user.id))
          .returning({ id: buyerProfiles.id });
        if (!updated.length) throw new Error("NO_PROFILE");
        await tx.update(users).set({ name, updatedAt: new Date() }).where(eq(users.id, user.id));
      });
    } else {
      const p = basicAccountSchema.safeParse(body);
      if (!p.success) return bad(p.error.issues[0].message);
      await db.update(users).set({ name: p.data.name, updatedAt: new Date() }).where(eq(users.id, user.id));
    }
  } catch (err) {
    if (err instanceof Error && err.message === "NO_PROFILE") {
      return bad("Finish onboarding before editing your company details.", 404);
    }
    console.error("[account/profile]", err);
    return bad("Could not save your details. Try again.", 500);
  }

  return NextResponse.json({ success: true });
}