import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeRequests } from "@/db/schema";
import { declineIntakeSchema } from "@/lib/intake";
import { requireWarehouseAdmin } from "@/lib/auth/helpers";

const db = getDb();

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const manager = await requireWarehouseAdmin();
  const parsed = declineIntakeSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const updated = await db
    .update(intakeRequests)
    .set({
      status: "declined",
      declineReason: parsed.data.reason,
      reviewedBy: manager.id,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(intakeRequests.id, params.id), eq(intakeRequests.status, "submitted")))
    .returning({ id: intakeRequests.id });

  if (!updated.length) {
    return NextResponse.json({ error: "This request has already been reviewed." }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}