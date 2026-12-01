import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db";
import { intakeRequests } from "@/db/schema";
import { requireRole, getSession } from "@/lib/auth/helpers";
import { INTAKE_STATUS_META } from "@/lib/intake";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Supply Requests" };
const db = getDb();

export default async function IntakeListPage() {
  await requireRole(["exporter", "farmer"]);
  const session = await getSession();

  const rows = await db.query.intakeRequests.findMany({
    where: eq(intakeRequests.requesterId, session!.user.id),
    orderBy: [desc(intakeRequests.createdAt)],
    with: { items: { with: { commodity: { columns: { name: true } } } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-neutral-900">Supply requests</h1>
          <p className="text-sm text-neutral-500 mt-0.5">Tell the warehouse what you have ready to deliver.</p>
        </div>
        <Link href="/portal/exporter/intake/new" className="btn-primary text-sm px-4 py-2">
          <Plus className="h-4 w-4" /> New request
        </Link>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-neutral-50">
              {["Reference", "Goods", "Location", "Drop-off", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-neutral-400">
                No requests yet. Create one when you have goods ready to supply.
              </td></tr>
            )}
            {rows.map((r) => {
              const meta = INTAKE_STATUS_META[r.status];
              return (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/portal/exporter/intake/${r.id}`} className="font-mono text-xs text-primary hover:underline">{r.requestRef}</Link>
                    <p className="text-xs text-neutral-400">{formatDate(r.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-700">
                    {r.items.map((i) => `${i.commodity.name} (${i.rawQuantity} ${i.rawUnit})`).join(", ")}
                  </td>
                  <td className="px-4 py-3 capitalize text-neutral-600">{r.warehouseLocation}</td>
                  <td className="px-4 py-3 text-neutral-600">{r.expectedDropOffDate ? formatDate(r.expectedDropOffDate) : "—"}</td>
                  <td className="px-4 py-3"><span className={`badge ${meta.className}`}>{meta.label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}