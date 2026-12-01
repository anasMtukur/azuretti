import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeRequests, intakeRequestItems } from "@/db/schema";
import { intakeRequestSchema, lineToMt } from "@/lib/intake";
import { requireRequester } from "@/lib/auth/helpers";

const db = getDb();

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await requireRequester();
  const parsed = intakeRequestSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { warehouseLocation, expectedDropOffDate, notes, items } = parsed.data;

  const ok = await db.transaction(async (tx) => {
    const updated = await tx
      .update(intakeRequests)
      .set({
        warehouseLocation,
        expectedDropOffDate: expectedDropOffDate ? new Date(expectedDropOffDate) : null,
        notes: notes || null,
        updatedAt: new Date(),
      })
      .where(and(
        eq(intakeRequests.id, params.id),
        eq(intakeRequests.requesterId, user.id),
        eq(intakeRequests.status, "submitted"),
      ))
      .returning({ id: intakeRequests.id });

    if (!updated.length) return false;

    await tx.delete(intakeRequestItems).where(eq(intakeRequestItems.requestId, params.id));
    await tx.insert(intakeRequestItems).values(
      items.map((i) => ({
        requestId:       params.id,
        commodityId:     i.commodityId,
        rawQuantity:     String(i.rawQuantity),
        rawUnit:         i.rawUnit,
        avgSackWeightKg: i.avgSackWeightKg ? String(i.avgSackWeightKg) : null,
        estimatedMt:     String(lineToMt(i)),
        notes:           i.notes || null,
      }))
    );
    return true;
  });

  if (!ok) {
    return NextResponse.json({ error: "This request can no longer be edited." }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}

// Cancel (soft, the record stays for audit)
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const user = await requireRequester();
  const updated = await db
    .update(intakeRequests)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(and(
      eq(intakeRequests.id, params.id),
      eq(intakeRequests.requesterId, user.id),
      eq(intakeRequests.status, "submitted"),
    ))
    .returning({ id: intakeRequests.id });

  if (!updated.length) {
    return NextResponse.json({ error: "This request can no longer be cancelled." }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}