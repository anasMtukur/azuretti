"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { WAREHOUSE_LOCATION_LABELS } from "@/lib/warehouse";
import { IntakeLinesEditor, emptyLine, linesToPayload, type LineState } from "@/components/shared/IntakeLinesEditor";

interface Props {
  commodities: { id: string; name: string }[];
  requestId?: string;
  initial?: { warehouseLocation: string; expectedDropOffDate: string; notes: string; lines: LineState[] };
}

export function IntakeRequestForm({ commodities, requestId, initial }: Props) {
  const router = useRouter();
  const isEdit = !!requestId;

  const [location, setLocation] = useState(initial?.warehouseLocation ?? "kano");
  const [dropOff,  setDropOff]  = useState(initial?.expectedDropOffDate ?? "");
  const [notes,    setNotes]    = useState(initial?.notes ?? "");
  const [lines,    setLines]    = useState<LineState[]>(initial?.lines ?? [emptyLine()]);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch(isEdit ? `/api/exporter/intake/${requestId}` : "/api/exporter/intake", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseLocation: location,
          expectedDropOffDate: dropOff || null,
          notes: notes || null,
          items: linesToPayload(lines),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Could not save the request."); return; }
      router.push("/portal/exporter/intake");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 bg-white border border-border rounded-xl p-6 max-w-3xl">
      {error && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-sm font-medium text-neutral-700">Drop-off warehouse *</label>
          <select value={location} onChange={(e) => setLocation(e.target.value)} className="input w-full">
            {Object.entries(WAREHOUSE_LOCATION_LABELS).map(([v, label]) => (
              <option key={v} value={v}>{label as string}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-neutral-700">Expected drop-off date</label>
          <input type="date" value={dropOff} onChange={(e) => setDropOff(e.target.value)} className="input w-full" />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-neutral-700">Goods available *</label>
        <p className="text-xs text-neutral-400">Estimates are fine. The warehouse measures and grades everything on arrival.</p>
        <IntakeLinesEditor lines={lines} commodities={commodities} onChange={setLines} />
      </div>

      <div className="space-y-1">
        <label className="text-sm font-medium text-neutral-700">Notes</label>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="input w-full resize-none"
                  placeholder="Harvest date, storage conditions, anything the warehouse should know…" />
      </div>

      <div className="flex items-center gap-3 pt-2 border-t border-border">
        <button type="submit" disabled={saving} className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : isEdit ? "Save changes" : "Submit request"}
        </button>
        <button type="button" onClick={() => router.push("/portal/exporter/intake")} className="text-sm text-neutral-500 hover:text-neutral-900">
          Cancel
        </button>
      </div>
    </form>
  );
}