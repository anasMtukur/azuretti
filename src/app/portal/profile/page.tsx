import { redirect } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { commodities, exporterProfiles, buyerProfiles, users } from "@/db/schema";
import { getSession } from "@/lib/auth/helpers";
import { initials } from "@/lib/utils";
import { ACCOUNT_FIELDS, profileKindForRole } from "@/lib/account";
import { ProfileTabs } from "@/components/portal/profile/ProfileTabs";

export const metadata = { title: "My profile" };
const db = getDb();

export default async function ProfilePage({ searchParams }: { searchParams: { tab?: string } }) {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const { id, role } = session.user;
  const kind = profileKindForRole(role);

  const user = await db.query.users.findFirst({
    where: eq(users.id, id),
    columns: { name: true, email: true },
  });
  if (!user) redirect("/auth/login");

  const profile =
    kind === "exporter" ? await db.query.exporterProfiles.findFirst({ where: eq(exporterProfiles.userId, id) })
    : kind === "buyer"  ? await db.query.buyerProfiles.findFirst({ where: eq(buyerProfiles.userId, id) })
    : null;

  if (kind !== "none" && !profile) redirect("/auth/onboarding");

  // Current values for the company fields
  const record = (profile ?? {}) as Record<string, unknown>;
  const values: Record<string, string> = {};
  for (const f of ACCOUNT_FIELDS[kind]) values[f.key] = String(record[f.key] ?? "");

  // Commodity preferences
  const commodityList = kind === "none" ? [] : await db
    .select({ id: commodities.id, name: commodities.name, slug: commodities.slug, category: commodities.category })
    .from(commodities)
    .where(and(eq(commodities.isActive, true), eq(commodities.isDeleted, false)))
    .orderBy(asc(commodities.sortOrder), asc(commodities.name));

  // interestedCommodities is string[]. Match on id, slug or name so entries saved
  // during onboarding are recognised whichever form they were stored in.
  const saved = ((profile as { interestedCommodities?: string[] | null } | null)?.interestedCommodities ?? []) as string[];
  const selectedIds = commodityList
    .filter((c) => saved.some((s) => s === c.id || s === c.slug || s.toLowerCase() === c.name.toLowerCase()))
    .map((c) => c.id);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center text-lg font-bold shrink-0">
          {initials(user.name ?? user.email)}
        </div>
        <div className="min-w-0">
          <h1 className="font-display font-bold text-2xl text-neutral-900 truncate">{user.name ?? user.email}</h1>
          <p className="text-sm text-neutral-500 truncate">
            {user.email} · <span className="capitalize">{role}</span>
          </p>
        </div>
      </div>

      <ProfileTabs
        kind={kind}
        email={user.email}
        name={user.name ?? ""}
        values={values}
        commodities={commodityList.map(({ id, name, category }) => ({ id, name, category }))}
        selectedIds={selectedIds}
        initialTab={searchParams.tab}
      />
    </div>
  );
}