import { GalleryListClient } from "@/components/website/GalleryListClient";
import { HeroSubSection } from "@/components/website/sections/HeroSubSection";
import { getDb } from "@/db";
import { galleries } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const metadata = { title: "Gallery | Azuretti Services" };
export const dynamic = "force-dynamic";

const db = getDb();

export default async function GalleryPage() {
  const rows = await db.query.galleries.findMany({
    where: eq(galleries.isPublished, true),
    orderBy: [desc(galleries.createdAt)],
    with: { images: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
  });

  const items = rows
    .filter((g) => g.images.length > 0)
    .map((g) => ({
      id: g.id, slug: g.slug, title: g.title, description: g.description,
      cover: g.images[0].url, count: g.images.length,
    }));

  return (
    <main className="min-h-screen bg-white">
      <HeroSubSection
        type="news"
        tagText="Stay informed"
        title="Gallery"
        description="Moments from our operations, partners, and events."
      />
      <GalleryListClient galleries={items} />
    </main>
  );
}