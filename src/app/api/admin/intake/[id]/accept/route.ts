import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeRequests, warehouseReceipts, warehouseReceiptItems } from "@/db/schema";
import { acceptIntakeSchema, lineToMt } from "@/lib/intake";
import { generateReceiptRef } from "@/lib/warehouse";
import { requireWarehouseAdmin } from "@/lib/auth/helpers";

const db = getDb();

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const manager = await requireWarehouseAdmin();
  const parsed = acceptIntakeSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const { warehouseLocation, warehouseName, notes, items } = parsed.data;

  const result = await db.transaction(async (tx) => {
    // Claim the request atomically, so two managers can't both accept it
    const [claimed] = await tx
      .update(intakeRequests)
      .set({ status: "accepted", reviewedBy: manager.id, reviewedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(intakeRequests.id, params.id), eq(intakeRequests.status, "submitted")))
      .returning();

    if (!claimed) return null;

    const [{ count }] = await tx.select({ count: sql<number>`count(*)::int` }).from(warehouseReceipts);

    const [receipt] = await tx
      .insert(warehouseReceipts)
      .values({
        receiptRef:        generateReceiptRef(warehouseLocation, count + 1), // ← ADJUST to your signature
        ownerId:           claimed.requesterId,
        agentId:           manager.id,
        warehouseLocation,
        warehouseName:     warehouseName || null,
        status:            "pending_inspection",
        notes:             notes || null,
      })
      .returning();

    await tx.insert(warehouseReceiptItems).values(
      items.map((i) => ({
        receiptId:       receipt.id,
        commodityId:     i.commodityId,
        rawQuantity:     String(i.rawQuantity),
        rawUnit:         i.rawUnit,
        sacksCount:      i.rawUnit === "sacks" ? Math.round(i.rawQuantity) : null,
        avgSackWeightKg: i.avgSackWeightKg ? String(i.avgSackWeightKg) : null,
        quantityMt:      String(lineToMt(i)),
      }))
    );

    await tx.update(intakeRequests).set({ receiptId: receipt.id }).where(eq(intakeRequests.id, params.id));

    return receipt;
  });

  if (!result) {
    return NextResponse.json({ error: "This request has already been reviewed." }, { status: 409 });
  }
  return NextResponse.json({ receiptId: result.id });
}