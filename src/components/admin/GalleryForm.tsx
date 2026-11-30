"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, X, ArrowLeft, ArrowRight } from "lucide-react";

interface Props {
  gallery: {
    id: string; title: string; slug: string; description: string | null;
    isPublished: boolean; images: string[];
  } | null;
}

const MAX_BYTES = 5 * 1024 * 1024;

export function GalleryForm({ gallery }: Props) {
  const router = useRouter();
  const isNew  = !gallery;
  const inputRef = useRef<HTMLInputElement>(null);

  const [title,       setTitle]       = useState(gallery?.title ?? "");
  const [slug,        setSlug]        = useState(gallery?.slug ?? "");
  const [description, setDescription] = useState(gallery?.description ?? "");
  const [isPublished, setIsPublished] = useState(gallery?.isPublished ?? false);
  const [images,      setImages]      = useState<string[]>(gallery?.images ?? []);
  const [uploading,   setUploading]   = useState(false);
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState("");

  function handleTitle(v: string) {
    setTitle(v);
    if (isNew) setSlug(v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
  }

  async function handleFiles(files: FileList) {
    setError("");
    const valid = Array.from(files).filter((f) => {
      if (f.size > MAX_BYTES) { setError(`${f.name} is larger than 5MB and was skipped.`); return false; }
      return true;
    });
    if (!valid.length) return;

    setUploading(true);
    try {
      const urls = await Promise.all(valid.map(async (file) => {
        const res = await fetch("/api/admin/gallery/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, contentType: file.type }),
        });
        const { uploadUrl, publicUrl } = await res.json();
        await fetch(uploadUrl, { method: "PUT", body: file });
        return publicUrl as string;
      }));
      setImages((prev) => [...prev, ...urls]);
    } catch {
      setError("One or more uploads failed. Try again.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function move(i: number, dir: -1 | 1) {
    setImages((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(isNew ? "/api/admin/gallery" : `/api/admin/gallery/${gallery!.id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, slug, description, isPublished, images }),
      });
      if (!res.ok) throw new Error();
      router.push("/admin/gallery");
      router.refresh();
    } catch {
      setError("Could not save. Check that the slug is unique.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-border rounded-xl p-6">
      {error && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>}

      <div className="space-y-1">
        <label className="text-sm font-medium text-neutral-700">Title *</label>
        <input required value={title} onChange={(e) => handleTitle(e.target.value)} className="input w-full" />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-neutral-700">URL slug *</label>
        <input required value={slug} onChange={(e) => setSlug(e.target.value)} className="input w-full font-mono text-xs" />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-neutral-700">Short description</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="input w-full resize-none" />
      </div>

      <div className="space-y-3">
        <label className="text-sm font-medium text-neutral-700">Images ({images.length})</label>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((url, i) => (
              <div key={url} className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-neutral-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button type="button" onClick={() => setImages((p) => p.filter((_, k) => k !== i))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Remove image">
                  <X className="h-3 w-3" />
                </button>
                <div className="absolute bottom-1 left-1 right-1 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                          className="w-6 h-6 rounded bg-black/60 text-white flex items-center justify-center disabled:opacity-30" aria-label="Move earlier">
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1}
                          className="w-6 h-6 rounded bg-black/60 text-white flex items-center justify-center disabled:opacity-30" aria-label="Move later">
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button type="button" disabled={uploading} onClick={() => inputRef.current?.click()}
                className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-border rounded-xl hover:border-primary/50 transition-colors disabled:opacity-60">
          {uploading ? <Loader2 className="h-5 w-5 text-neutral-400 animate-spin" /> : <Upload className="h-5 w-5 text-neutral-400" />}
          <span className="text-sm text-neutral-500">
            {uploading ? "Uploading…" : "Click to upload · JPG, PNG, WEBP, GIF · max 5MB each"}
          </span>
        </button>
        <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif"
               className="hidden" onChange={(e) => e.target.files && handleFiles(e.target.files)} />
      </div>

      <div className="flex items-center gap-2">
        <input type="checkbox" id="pub" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="rounded border-border" />
        <label htmlFor="pub" className="text-sm text-neutral-700">Published (visible on the public site)</label>
      </div>

      <div className="flex items-center gap-3 pt-2 border-t border-border">
        <button type="submit" disabled={saving || uploading}
                className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : isNew ? "Create gallery" : "Save changes"}
        </button>
        <button type="button" onClick={() => router.push("/admin/gallery")} className="text-sm text-neutral-500 hover:text-neutral-900">
          Cancel
        </button>
      </div>
    </form>
  );
}