"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function CancelIntakeButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function cancel() {
    if (!confirm("Cancel this supply request?")) return;
    setLoading(true);
    const res = await fetch(`/api/exporter/intake/${id}`, { method: "DELETE" });
    setLoading(false);
    if (res.ok) { router.push("/portal/exporter/intake"); router.refresh(); }
    else alert((await res.json()).error ?? "Could not cancel.");
  }

  return (
    <button onClick={cancel} disabled={loading}
            className="inline-flex items-center gap-1.5 text-sm text-red-500 hover:underline disabled:opacity-50">
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      Cancel this request
    </button>
  );
}