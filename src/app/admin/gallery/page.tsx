import { requireRole } from "@/lib/auth/helpers";
import { getDb } from "@/db";
import { galleries, galleryImages } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { GalleryRowDelete } from "@/components/admin/GalleryRowDelete";

const db = getDb();

export const metadata = { title: "Gallery – Admin" };

export default async function AdminGalleryPage() {
  await requireRole(["admin"]);

  const rows = await db
    .select({
      id: galleries.id,
      title: galleries.title,
      slug: galleries.slug,
      isPublished: galleries.isPublished,
      updatedAt: galleries.updatedAt,
      imageCount: sql<number>`count(${galleryImages.id})::int`,
    })
    .from(galleries)
    .leftJoin(galleryImages, eq(galleryImages.galleryId, galleries.id))
    .groupBy(galleries.id)
    .orderBy(desc(galleries.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-neutral-900">Gallery</h1>
          <p className="text-sm text-neutral-500 mt-0.5">{rows.length} galleries</p>
        </div>
        <Link href="/admin/gallery/new" className="btn-primary text-sm px-4 py-2">
          <Plus className="h-4 w-4" /> Add Gallery
        </Link>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-neutral-50">
              {["Title", "Images", "Status", "Updated", "Actions"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-neutral-400">No galleries yet.</td></tr>
            )}
            {rows.map((g) => (
              <tr key={g.id} className="hover:bg-neutral-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-neutral-900">{g.title}</p>
                  <p className="text-xs text-neutral-400">{g.slug}</p>
                </td>
                <td className="px-4 py-3 text-neutral-600">{g.imageCount}</td>
                <td className="px-4 py-3">
                  <span className={`badge ${g.isPublished ? "bg-green-100 text-green-700" : "bg-neutral-100 text-neutral-500"}`}>
                    {g.isPublished ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-neutral-400">{formatDate(g.updatedAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/gallery/${g.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                      <Pencil className="h-3 w-3" /> Edit
                    </Link>
                    <GalleryRowDelete id={g.id} title={g.title} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}