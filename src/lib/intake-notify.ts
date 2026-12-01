import { intakeRequests, users } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { sendIntakeRequestEmail } from "./nodemailer/intake-request-email";

const db = getDb();

export async function notifyWarehouseManagers(requestId: string) {
  const request = await db.query.intakeRequests.findFirst({
    where: eq(intakeRequests.id, requestId),
    with: {
      requester: { columns: { name: true, email: true } },
      items: { with: { commodity: { columns: { name: true } } } },
    },
  });
  if (!request) return;

  const managers = await db
    .select({ email: users.email })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.adminRole, "warehouse_manager"), eq(users.isActive, true)));

  const summary = request.items
    .map((i) => `• ${i.commodity.name}: ${i.rawQuantity} ${i.rawUnit} (~${Number(i.estimatedMt).toFixed(2)} MT)`)
    .join("\n");

  await sendIntakeRequestEmail({
    to:            managers.map((m) => m.email),
    requestRef:    request.requestRef,
    requesterName: request.requester.name ?? request.requester.email,
    summary:       `Location: ${request.warehouseLocation}\n${summary}`,
    url:           `${process.env.NEXT_PUBLIC_APP_URL}/admin/warehouse/intake/${request.id}`,
  });
}