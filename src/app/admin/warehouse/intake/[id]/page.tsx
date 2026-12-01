import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { commodities, intakeRequests } from "@/db/schema";
import { requireRole } from "@/lib/auth/helpers";
import { INTAKE_STATUS_META } from "@/lib/intake";
import { formatDate } from "@/lib/utils";
import { IntakeReviewPanel } from "@/components/exporter/intake/IntakeReviewPanel";

const db = getDb();

export default async function AdminIntakeDetailPage({ params }: { params: { id: string } }) {
  await requireRole(["admin"]);

  const request = await db.query.intakeRequests.findFirst({
    where: eq(intakeRequests.id, params.id),
    with: {
      requester: { columns: { name: true, email: true, role: true } },
      items: { with: { commodity: { columns: { name: true } } } },
    },
  });
  if (!request) notFound();

  const meta = INTAKE_STATUS_META[request.status];

  const list = await db
    .select({ id: commodities.id, name: commodities.name })
    .from(commodities)
    .where(eq(commodities.isDeleted, false))
    .orderBy(asc(commodities.name));

  return (
    <div className="space-y-6 max-w-3xl">
      <Link href="/admin/warehouse/intake" className="text-sm text-neutral-500 hover:text-neutral-900">← All intake requests</Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-neutral-400">{request.requestRef}</p>
          <h1 className="font-display font-bold text-2xl text-neutral-900">{request.requester.name ?? request.requester.email}</h1>
          <p className="text-sm text-neutral-500 mt-0.5 capitalize">
            {request.requester.role} · submitted {formatDate(request.createdAt)}
            {request.expectedDropOffDate && ` · expected ${formatDate(request.expectedDropOffDate)}`}
          </p>
        </div>
        <span className={`badge ${meta.className}`}>{meta.label}</span>
      </div>

      {request.notes && (
        <div className="bg-white border border-border rounded-xl p-4 text-sm text-neutral-700">
          <p className="text-xs font-semibold text-neutral-400 mb-1">Requester notes</p>
          {request.notes}
        </div>
      )}

      {request.status === "submitted" ? (
        <IntakeReviewPanel
          requestId={request.id}
          commodities={list}
          initialLocation={request.warehouseLocation}
          initialLines={request.items.map((i) => ({
            commodityId: i.commodityId,
            rawQuantity: String(Number(i.rawQuantity)),
            rawUnit: i.rawUnit,
            avgSackWeightKg: i.avgSackWeightKg ? String(Number(i.avgSackWeightKg)) : "",
          }))}
        />
      ) : (
        <div className="space-y-4">
          <div className="card divide-y divide-border bg-white">
            {request.items.map((i) => (
              <div key={i.id} className="px-4 py-3 flex items-center justify-between text-sm">
                <span className="font-medium text-neutral-900">{i.commodity.name}</span>
                <span className="text-neutral-600">{i.rawQuantity} {i.rawUnit} · ~{Number(i.estimatedMt).toFixed(2)} MT</span>
              </div>
            ))}
          </div>
          {request.status === "declined" && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <p className="font-medium">Declined</p><p className="mt-1">{request.declineReason}</p>
            </div>
          )}
          {request.status === "accepted" && request.receiptId && (
            <Link href={`/admin/warehouse/receipts/${request.receiptId}`} className="btn-primary inline-flex text-sm px-4 py-2">
              Open receipt
            </Link>
          )}
        </div>
      )}
    </div>
  );
}