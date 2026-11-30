import { NextResponse } from "next/server";
import { galleries, galleryImages } from "@/db/schema";
import { requireRole } from "@/lib/auth/helpers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";

const db = getDb();

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  await requireRole(["admin"]);
  const { title, slug, description, isPublished, images } = await req.json();

  await db.transaction(async (tx) => {
    await tx
      .update(galleries)
      .set({ title, slug, description: description || null, isPublished: !!isPublished, updatedAt: new Date() })
      .where(eq(galleries.id, params.id));

    // Replace image list, preserving the order sent by the client
    await tx.delete(galleryImages).where(eq(galleryImages.galleryId, params.id));
    if (images?.length) {
      await tx.insert(galleryImages).values(
        (images as string[]).map((url, i) => ({ galleryId: params.id, url, sortOrder: i }))
      );
    }
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  await requireRole(["admin"]);
  await db.delete(galleries).where(eq(galleries.id, params.id)); // images cascade
  return NextResponse.json({ success: true });
}