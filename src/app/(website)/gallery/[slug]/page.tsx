import { GalleryViewer } from "@/components/website/GalleryViewer";
import { HeroSubSection } from "@/components/website/sections/HeroSubSection";
import { getDb } from "@/db";
import { galleries } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const db = getDb();

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const g = await db.query.galleries.findFirst({ where: eq(galleries.slug, params.slug) });
  return { title: g ? `${g.title} | Azuretti Services` : "Not found" };
}

export default async function GalleryDetailPage({ params }: { params: { slug: string } }) {
  const gallery = await db.query.galleries.findFirst({
    where: eq(galleries.slug, params.slug),
    with: { images: { orderBy: (i, { asc }) => [asc(i.sortOrder)] } },
  });

  if (!gallery || !gallery.isPublished) notFound();

  return (
    <main className="min-h-screen bg-white">
      <HeroSubSection
        type="news"
        tagText="Stay informed"
        title={gallery.title}
        description={gallery.description ? gallery.description : ""}
      />
      <GalleryViewer
        title={gallery.title}
        description={gallery.description}
        images={gallery.images.map((i) => i.url)}
      />
    </main>
  );
}