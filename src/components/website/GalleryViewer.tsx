"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, LayoutGrid, GalleryHorizontal, X } from "lucide-react";

interface Props { title: string; description: string | null; images: string[] }

export function GalleryViewer({ title, description, images }: Props) {
  const [view,     setView]     = useState<"grid" | "carousel">("grid");
  const [current,  setCurrent]  = useState(0);          // carousel index
  const [lightbox, setLightbox] = useState<number | null>(null);

  const next = useCallback(() => setCurrent((c) => (c + 1) % images.length), [images.length]);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + images.length) % images.length), [images.length]);

  const lbNext = useCallback(() => setLightbox((i) => (i === null ? i : (i + 1) % images.length)), [images.length]);
  const lbPrev = useCallback(() => setLightbox((i) => (i === null ? i : (i - 1 + images.length) % images.length)), [images.length]);

  // Keyboard: lightbox takes priority, otherwise carousel
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (lightbox !== null) {
        if (e.key === "Escape")     setLightbox(null);
        if (e.key === "ArrowRight") lbNext();
        if (e.key === "ArrowLeft")  lbPrev();
      } else if (view === "carousel") {
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft")  prev();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, view, next, prev, lbNext, lbPrev]);

  // Lock page scroll while lightbox is open
  useEffect(() => {
    document.body.style.overflow = lightbox !== null ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [lightbox]);

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <Link href="/gallery" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 mb-6">
        <ArrowLeft className="h-4 w-4" /> {"All galleries"}
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-end gap-4 mb-8">
        {/* <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-neutral-900">{title}</h1>
          {description && <p className="text-neutral-500 mt-2">{description}</p>}
        </div> */}

        <div className="flex gap-1 bg-neutral-100 rounded-lg p-1 w-fit" role="tablist" aria-label={"View mode"}>
          {([
            { id: "grid" as const,     label: "Thumbnails", icon: LayoutGrid },
            { id: "carousel" as const, label: "Carousel",   icon: GalleryHorizontal },
          ]).map(({ id, label, icon: Icon }) => (
            <button key={id} role="tab" aria-selected={view === id} onClick={() => setView(id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                      view === id ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
                    }`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Thumbnail view */}
      {view === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map((url, i) => (
            <button key={url} onClick={() => setLightbox(i)}
                    className="aspect-square rounded-xl overflow-hidden bg-neutral-100 group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`${title} ${i + 1}`} loading="lazy"
                   className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            </button>
          ))}
        </div>
      )}

      {/* Carousel view */}
      {view === "carousel" && (
        <div className="space-y-3">
          <div className="relative bg-neutral-900 rounded-2xl overflow-hidden aspect-[16/10] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={images[current]} alt={`${title} ${current + 1}`} className="max-w-full max-h-full object-contain" />

            {images.length > 1 && (
              <>
                <button onClick={prev} aria-label={"Previous image"}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={next} aria-label={"Next image"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <span className="absolute bottom-3 right-3 text-xs font-medium bg-black/60 text-white px-2 py-1 rounded-full">
              {current + 1} / {images.length}
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {images.map((url, i) => (
              <button key={url} onClick={() => setCurrent(i)}
                      className={`shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                        i === current ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                      }`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
             role="dialog" aria-modal="true" onClick={() => setLightbox(null)}>
          <button onClick={() => setLightbox(null)} aria-label={"Close"}
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); lbPrev(); }} aria-label={"Previous image"}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); lbNext(); }} aria-label={"Next image"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[lightbox]} alt={`${title} ${lightbox + 1}`}
               className="max-w-full max-h-full object-contain" onClick={(e) => e.stopPropagation()} />
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs text-white/80">
            {lightbox + 1} / {images.length}
          </span>
        </div>
      )}
    </main>
  );
}