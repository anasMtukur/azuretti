import { requireRole } from "@/lib/auth/helpers";
import { galleries } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { GalleryForm } from "@/components/admin/GalleryForm";

const db = getDb();

export default async function AdminGalleryEditPage({ params }: { params: { id: string } }) {
  await requireRole(["admin"]);
  const isNew = params.id === "new";

  const gallery = isNew
    ? null
    : await db.query.galleries.findFirst({
        where: eq(galleries.id, params.id),
        with: { images: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
      });

  if (!isNew && !gallery) notFound();

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-display font-bold text-2xl text-neutral-900">
        {isNew ? "Add Gallery" : "Edit Gallery"}
      </h1>
      <GalleryForm
        gallery={gallery ? { ...gallery, images: gallery.images.map((i) => i.url) } : null}
      />
    </div>
  );
}