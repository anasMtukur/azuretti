import { and, eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { commodities } from "@/db/schema";
import { requireRole } from "@/lib/auth/helpers";
import { IntakeRequestForm } from "@/components/exporter/intake/IntakeRequestForm";

const db = getDb();

export default async function NewIntakePage() {
  await requireRole(["exporter", "farmer"]);
  const list = await db
    .select({ id: commodities.id, name: commodities.name })
    .from(commodities)
    .where(and(eq(commodities.isActive, true), eq(commodities.isDeleted, false)))
    .orderBy(asc(commodities.name));

  return (
    <div className="space-y-6">
      <h1 className="font-display font-bold text-2xl text-neutral-900">New supply request</h1>
      <IntakeRequestForm commodities={list} />
    </div>
  );
}