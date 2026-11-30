import { NextResponse } from "next/server";
import { galleries, galleryImages } from "@/db/schema";
import { requireRole } from "@/lib/auth/helpers";
import { getDb } from "@/db";

const db = getDb();

export async function POST(req: Request) {
  await requireRole(["admin"]);
  const { title, slug, description, isPublished, images } = await req.json();

  const gallery = await db.transaction(async (tx) => {
    const [g] = await tx
      .insert(galleries)
      .values({ title, slug, description: description || null, isPublished: !!isPublished })
      .returning();

    if (images?.length) {
      await tx.insert(galleryImages).values(
        (images as string[]).map((url, i) => ({ galleryId: g.id, url, sortOrder: i }))
      );
    }
    return g;
  });

  return NextResponse.json(gallery);
}