import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { commodities, exporterProfiles, buyerProfiles } from "@/db/schema";
import { getAccountUser } from "@/lib/auth/account";
import { profileKindForRole, commodityPrefsSchema } from "@/lib/account";

const db = getDb();
const bad = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function PATCH(req: Request) {
  const user = await getAccountUser();
  if (!user) return bad("You are not signed in.", 401);

  const kind = profileKindForRole(user.role);
  if (kind === "none") return bad("Your account type has no commodity preferences.");

  const parsed = commodityPrefsSchema.safeParse(await req.json());
  if (!parsed.success) return bad(parsed.error.issues[0].message);

  // Keep only commodities that still exist
  const ids = [...new Set(parsed.data.commodityIds)];
  const valid = ids.length
    ? await db
        .select({ id: commodities.id })
        .from(commodities)
        .where(and(inArray(commodities.id, ids), eq(commodities.isDeleted, false)))
    : [];
  const clean = valid.map((v) => v.id);

  const updated =
    kind === "exporter"
      ? await db.update(exporterProfiles)
          .set({ interestedCommodities: clean, updatedAt: new Date() })
          .where(eq(exporterProfiles.userId, user.id))
          .returning({ id: exporterProfiles.id })
      : await db.update(buyerProfiles)
          .set({ interestedCommodities: clean, updatedAt: new Date() })
          .where(eq(buyerProfiles.userId, user.id))
          .returning({ id: buyerProfiles.id });

  if (!updated.length) return bad("Finish onboarding first.", 404);
  return NextResponse.json({ success: true, commodityIds: clean });
}