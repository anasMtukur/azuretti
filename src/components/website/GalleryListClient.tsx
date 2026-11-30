"use client";

import Link from "next/link";
import { Images } from "lucide-react";

interface Item { id: string; slug: string; title: string; description: string | null; cover: string; count: number }

export function GalleryListClient({ galleries }: { galleries: Item[] }) {
  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      {galleries.length === 0 ? (
        <p className="text-neutral-400 text-sm">{"No galleries have been published yet."}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {galleries.map((g) => (
            <Link key={g.id} href={`/gallery/${g.slug}`}
                  className="group bg-white rounded-2xl border border-neutral-200 overflow-hidden hover:shadow-md transition-shadow">
              <div className="aspect-[4/3] bg-neutral-100 overflow-hidden relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.cover} alt={g.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 text-xs font-medium bg-black/60 text-white px-2 py-1 rounded-full">
                  <Images className="h-3 w-3" /> {g.count}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-display font-semibold text-neutral-900 group-hover:text-primary transition-colors">{g.title}</h3>
                {g.description && <p className="text-sm text-neutral-500 mt-1 line-clamp-2">{g.description}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}