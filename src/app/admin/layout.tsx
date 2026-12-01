import { count, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth/helpers";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { PortalTopbar } from "@/components/portal/PortalTopbar";
import { getDb } from "@/db"
import { intakeRequests } from "@/db/schema";

const db = getDb();

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole(["admin"]);

  let pendingIntakeCount = 0;
  if (!user.adminRole || user.adminRole === "warehouse_manager") {
    const [{ value }] = await db.select({ value: count() }).from(intakeRequests).where(eq(intakeRequests.status, "submitted"));
    pendingIntakeCount = value;
  }

  return (
    <div className="flex h-screen bg-neutral-50 overflow-hidden">
      <AdminSidebar user={user} pendingIntakeCount={pendingIntakeCount} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <PortalTopbar user={user} />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}