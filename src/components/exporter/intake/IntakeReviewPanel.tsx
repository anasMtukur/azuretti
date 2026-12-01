"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { WAREHOUSE_LOCATION_LABELS } from "@/lib/warehouse";
import { IntakeLinesEditor, linesToPayload, type LineState } from "@/components/shared/IntakeLinesEditor";

interface Props {
  requestId: string;
  commodities: { id: string; name: string }[];
  initialLocation: string;
  initialLines: LineState[];
}

export function IntakeReviewPanel({ requestId, commodities, initialLocation, initialLines }: Props) {
  const router = useRouter();
  const [location,  setLocation]  = useState(initialLocation);
  const [bay,       setBay]       = useState("");
  const [notes,     setNotes]     = useState("");
  const [lines,     setLines]     = useState<LineState[]>(initialLines);
  const [reason,    setReason]    = useState("");
  const [declining, setDeclining] = useState(false);
  const [busy,      setBusy]      = useState<"accept" | "decline" | null>(null);
  const [error,     setError]     = useState("");

  async function accept() {
    setBusy("accept"); setError("");
    try {
      const res = await fetch(`/api/admin/intake/${requestId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warehouseLocation: location, warehouseName: bay || null, notes: notes || null, items: linesToPayload(lines) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Could not accept."); return; }
      router.push(`/admin/warehouse/receipts/${data.receiptId}`);
      router.refresh();
    } finally { setBusy(null); }
  }

  async function decline() {
    setBusy("decline"); setError("");
    try {
      const res = await fetch(`/api/admin/intake/${requestId}/decline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Could not decline."); return; }
      router.push("/admin/warehouse/intake");
      router.refresh();
    } finally { setBusy(null); }
  }

  return (
    <div className="space-y-5 bg-white border border-border rounded-xl p-6">
      {error && <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>}

      <div>
        <h2 className="font-medium text-neutral-900">Review and adjust</h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          What you confirm here becomes the warehouse receipt (pending inspection). Grading comes next.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-sm font-medium text-neutral-700">Warehouse</label>
          <select value={location} onChange={(e) => setLocation(e.target.value)} className="input w-full">
            {Object.entries(WAREHOUSE_LOCATION_LABELS).map(([v, label]) => <option key={v} value={v}>{label as string}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-neutral-700">Bay / zone (optional)</label>
          <input value={bay} onChange={(e) => setBay(e.target.value)} className="input w-full" />
        </div>
      </div>

      <IntakeLinesEditor lines={lines} commodities={commodities} onChange={setLines} />

      <div className="space-y-1">
        <label className="text-sm font-medium text-neutral-700">Receipt notes (optional)</label>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input w-full resize-none" />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border">
        <button onClick={accept} disabled={!!busy}
                className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {busy === "accept" && <Loader2 className="h-4 w-4 animate-spin" />}
          Accept and create receipt
        </button>
        {!declining && (
          <button onClick={() => setDeclining(true)} className="text-sm text-red-500 hover:underline">Decline</button>
        )}
      </div>

      {declining && (
        <div className="space-y-2 p-4 border border-red-200 bg-red-50/50 rounded-lg">
          <label className="text-sm font-medium text-neutral-700">Reason for declining (shown to the requester)</label>
          <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input w-full resize-none" />
          <div className="flex items-center gap-3">
            <button onClick={decline} disabled={!!busy || reason.trim().length < 5}
                    className="px-4 py-1.5 text-sm font-medium rounded-lg bg-red-600 text-white disabled:opacity-50 inline-flex items-center gap-2">
              {busy === "decline" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm decline
            </button>
            <button onClick={() => setDeclining(false)} className="text-sm text-neutral-500">Back</button>
          </div>
        </div>
      )}
    </div>
  );
}