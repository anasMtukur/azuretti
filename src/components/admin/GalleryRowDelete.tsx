"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function GalleryRowDelete({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (!confirm(`Delete gallery "${title}" and all its images? This cannot be undone.`)) return;
    setLoading(true);
    await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
    router.refresh();
    setLoading(false);
  }

  return (
    <button onClick={remove} disabled={loading}
            className="inline-flex items-center gap-1 text-xs font-medium text-red-500 hover:underline disabled:opacity-50">
      {loading && <Loader2 className="h-3 w-3 animate-spin" />}
      {loading ? "Deleting…" : "Delete"}
    </button>
  );
}