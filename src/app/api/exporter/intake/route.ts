import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeRequests, intakeRequestItems } from "@/db/schema";
import { intakeRequestSchema, generateIntakeRef, lineToMt } from "@/lib/intake";
import { notifyWarehouseManagers } from "@/lib/intake-notify";
import { requireRequester } from "@/lib/auth/helpers";

const db = getDb();

export async function POST(req: Request) {
  const user = await requireRequester();
  const parsed = intakeRequestSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { warehouseLocation, expectedDropOffDate, notes, items } = parsed.data;

  const created = await db.transaction(async (tx) => {
    const [{ count }] = await tx.select({ count: sql<number>`count(*)::int` }).from(intakeRequests);

    const [request] = await tx
      .insert(intakeRequests)
      .values({
        requestRef:          generateIntakeRef(count + 1),
        requesterId:         user.id,
        warehouseLocation,
        expectedDropOffDate: expectedDropOffDate ? new Date(expectedDropOffDate) : null,
        notes:               notes || null,
      })
      .returning();

    await tx.insert(intakeRequestItems).values(
      items.map((i) => ({
        requestId:       request.id,
        commodityId:     i.commodityId,
        rawQuantity:     String(i.rawQuantity),
        rawUnit:         i.rawUnit,
        avgSackWeightKg: i.avgSackWeightKg ? String(i.avgSackWeightKg) : null,
        estimatedMt:     String(lineToMt(i)),
        notes:           i.notes || null,
      }))
    );
    return request;
  });

  notifyWarehouseManagers(created.id).catch(console.error); // fire and forget

  return NextResponse.json({ id: created.id });
}