"use client";

import { Plus, Trash2 } from "lucide-react";
import { WEIGHT_UNITS, UNIT_LABELS } from "@/lib/intake";

export interface LineState {
  commodityId: string;
  rawQuantity: string;
  rawUnit: (typeof WEIGHT_UNITS)[number];
  avgSackWeightKg: string;
}

export const emptyLine = (): LineState => ({
  commodityId: "", rawQuantity: "", rawUnit: "kg", avgSackWeightKg: "",
});

interface Props {
  lines: LineState[];
  commodities: { id: string; name: string }[];
  onChange: (lines: LineState[]) => void;
}

export function IntakeLinesEditor({ lines, commodities, onChange }: Props) {
  function update(i: number, patch: Partial<LineState>) {
    onChange(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  return (
    <div className="space-y-3">
      {lines.map((line, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-end p-3 border border-border rounded-lg bg-neutral-50/50">
          <div className="col-span-12 sm:col-span-4 space-y-1">
            <label className="text-xs font-medium text-neutral-600">Commodity</label>
            <select required value={line.commodityId} onChange={(e) => update(i, { commodityId: e.target.value })} className="input w-full text-sm">
              <option value="">Select…</option>
              {commodities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-span-6 sm:col-span-2 space-y-1">
            <label className="text-xs font-medium text-neutral-600">Quantity</label>
            <input required type="number" min="0" step="any" value={line.rawQuantity}
                   onChange={(e) => update(i, { rawQuantity: e.target.value })} className="input w-full text-sm" />
          </div>
          <div className="col-span-6 sm:col-span-2 space-y-1">
            <label className="text-xs font-medium text-neutral-600">Unit</label>
            <select value={line.rawUnit} onChange={(e) => update(i, { rawUnit: e.target.value as LineState["rawUnit"] })} className="input w-full text-sm">
              {WEIGHT_UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
            </select>
          </div>
          <div className="col-span-10 sm:col-span-3 space-y-1">
            {line.rawUnit === "sacks" && (
              <>
                <label className="text-xs font-medium text-neutral-600">Avg weight per sack (kg)</label>
                <input required type="number" min="0" step="any" value={line.avgSackWeightKg}
                       onChange={(e) => update(i, { avgSackWeightKg: e.target.value })} className="input w-full text-sm" />
              </>
            )}
          </div>
          <div className="col-span-2 sm:col-span-1 flex justify-end">
            <button type="button" disabled={lines.length === 1} onClick={() => onChange(lines.filter((_, k) => k !== i))}
                    className="p-2 text-neutral-400 hover:text-red-500 disabled:opacity-30" aria-label="Remove line">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...lines, emptyLine()])}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <Plus className="h-4 w-4" /> Add another commodity
      </button>
    </div>
  );
}

export function linesToPayload(lines: LineState[]) {
  return lines.map((l) => ({
    commodityId:     l.commodityId,
    rawQuantity:     Number(l.rawQuantity),
    rawUnit:         l.rawUnit,
    avgSackWeightKg: l.rawUnit === "sacks" && l.avgSackWeightKg ? Number(l.avgSackWeightKg) : null,
  }));
}