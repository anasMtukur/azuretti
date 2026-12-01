import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { intakeRequests } from "@/db/schema";
import { requireRole } from "@/lib/auth/helpers";
import { INTAKE_STATUS_META } from "@/lib/intake";
import { formatDate } from "@/lib/utils";

const db = getDb();
export const metadata = { title: "Intake Requests – Admin" };

const TABS = ["submitted", "accepted", "declined", "cancelled", "all"] as const;

export default async function AdminIntakePage({ searchParams }: { searchParams: { status?: string } }) {
  await requireRole(["admin"]);
  const status = (TABS as readonly string[]).includes(searchParams.status ?? "") ? searchParams.status! : "submitted";

  const rows = await db.query.intakeRequests.findMany({
    where: status === "all" ? undefined : eq(intakeRequests.status, status as any),
    orderBy: [desc(intakeRequests.createdAt)],
    with: {
      requester: { columns: { name: true, email: true } },
      items: { with: { commodity: { columns: { name: true } } } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-neutral-900">Intake requests</h1>
        <p className="text-sm text-neutral-500 mt-0.5">Goods farmers and exporters have declared as ready for delivery.</p>
      </div>

      <div className="flex gap-1 bg-neutral-100 rounded-lg p-1 w-fit">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/warehouse/intake?status=${t}`}
                className={`px-3 py-1.5 rounded-md text-sm font-medium capitalize transition-all ${
                  status === t ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
                }`}>
            {t}
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-neutral-50">
              {["Reference", "From", "Goods", "Location", "Drop-off", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-neutral-400">Nothing here.</td></tr>
            )}
            {rows.map((r) => {
              const meta = INTAKE_STATUS_META[r.status];
              return (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/warehouse/intake/${r.id}`} className="font-mono text-xs text-primary hover:underline">{r.requestRef}</Link>
                    <p className="text-xs text-neutral-400">{formatDate(r.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3 text-neutral-700">{r.requester.name ?? r.requester.email}</td>
                  <td className="px-4 py-3 text-neutral-600">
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