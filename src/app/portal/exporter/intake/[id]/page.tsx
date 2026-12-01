import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { commodities, intakeRequests } from "@/db/schema";
import { requireRole, getSession } from "@/lib/auth/helpers";
import { INTAKE_STATUS_META } from "@/lib/intake";
import { formatDate } from "@/lib/utils";
import { IntakeRequestForm } from "@/components/exporter/intake/IntakeRequestForm";
import { CancelIntakeButton } from "@/components/exporter/intake/CancelIntakeButton";

const db = getDb();

export default async function IntakeDetailPage({ params }: { params: { id: string } }) {
  await requireRole(["exporter", "farmer"]);
  const session = await getSession();

  const request = await db.query.intakeRequests.findFirst({
    where: and(eq(intakeRequests.id, params.id), eq(intakeRequests.requesterId, session!.user.id)),
    with: { items: { with: { commodity: { columns: { name: true } } } } },
  });
  if (!request) notFound();

  const meta = INTAKE_STATUS_META[request.status];

  const header = (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="font-mono text-xs text-neutral-400">{request.requestRef}</p>
        <h1 className="font-display font-bold text-2xl text-neutral-900">Supply request</h1>
        <p className="text-sm text-neutral-500 mt-0.5">Submitted {formatDate(request.createdAt)}</p>
      </div>
      <span className={`badge ${meta.className}`}>{meta.label}</span>
    </div>
  );

  if (request.status === "submitted") {
    const list = await db
      .select({ id: commodities.id, name: commodities.name })
      .from(commodities)
      .where(and(eq(commodities.isActive, true), eq(commodities.isDeleted, false)))
      .orderBy(asc(commodities.name));

    return (
      <div className="space-y-6">
        {header}
        <IntakeRequestForm
          commodities={list}
          requestId={request.id}
          initial={{
            warehouseLocation: request.warehouseLocation,
            expectedDropOffDate: request.expectedDropOffDate?.toISOString().slice(0, 10) ?? "",
            notes: request.notes ?? "",
            lines: request.items.map((i) => ({
              commodityId: i.commodityId,
              rawQuantity: String(Number(i.rawQuantity)),
              rawUnit: i.rawUnit,
              avgSackWeightKg: i.avgSackWeightKg ? String(Number(i.avgSackWeightKg)) : "",
            })),
          }}
        />
        <CancelIntakeButton id={request.id} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {header}

      {request.status === "declined" && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <p className="font-medium">Declined by the warehouse</p>
          <p className="mt-1">{request.declineReason}</p>
        </div>
      )}
      {request.status === "accepted" && request.receiptId && (
        <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
          The warehouse accepted this request and created a receipt.{" "}
          <Link href={`/portal/exporter/warehouse/${request.receiptId}`} className="font-medium underline">View receipt</Link>
        </div>
      )}

      <div className="card divide-y divide-border bg-white">
        {request.items.map((i) => (
          <div key={i.id} className="px-4 py-3 flex items-center justify-between text-sm">
            <span className="font-medium text-neutral-900">{i.commodity.name}</span>
            <span className="text-neutral-600">{i.rawQuantity} {i.rawUnit} · ~{Number(i.estimatedMt).toFixed(2)} MT</span>
          </div>
        ))}
      </div>
    </div>
  );
}