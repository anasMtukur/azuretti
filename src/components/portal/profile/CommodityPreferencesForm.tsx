"use client";

import { useMemo, useState } from "react";
import { Check, Loader2 } from "lucide-react";

interface Props {
  commodities: { id: string; name: string; category: string }[];
  selectedIds: string[];
}

export function CommodityPreferencesForm({ commodities, selectedIds }: Props) {
  const [saved,    setSaved]    = useState<string[]>(selectedIds);
  const [selected, setSelected] = useState<Set<string>>(new Set(selectedIds));
  const [saving,   setSaving]   = useState(false);
  const [msg,      setMsg]      = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof commodities>();
    for (const c of commodities) map.set(c.category, [...(map.get(c.category) ?? []), c]);
    return [...map.entries()];
  }, [commodities]);

  const dirty =
    selected.size !== saved.length || saved.some((id) => !selected.has(id));

  function toggle(id: string) {
    setMsg(null);
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/commodities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commodityIds: [...selected] }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: "error", text: data.error ?? "Could not save." }); return; }
      setSaved(data.commodityIds);
      setMsg({ type: "ok", text: "Your commodity preferences have been saved." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 bg-white border border-border rounded-xl p-6">
      <div>
        <h2 className="font-medium text-neutral-900">Commodities you're interested in</h2>
        <p className="text-sm text-neutral-500 mt-0.5">Select all that apply. {selected.size} selected.</p>
      </div>

      {msg && (
        <div role="status" className={`px-4 py-3 rounded-lg text-sm border ${
          msg.type === "ok" ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-600"
        }`}>
          {msg.text}
        </div>
      )}

      {grouped.length === 0 && <p className="text-sm text-neutral-400">No commodities are available yet.</p>}

      {grouped.map(([category, items]) => (
        <fieldset key={category} className="space-y-2">
          <legend className="text-sm font-medium text-neutral-700 capitalize">{category}</legend>
          <div className="flex flex-wrap gap-2">
            {items.map((c) => {
              const on = selected.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(c.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    on
                      ? "bg-primary/10 border-primary text-primary font-medium"
                      : "bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400"
                  }`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="pt-2 border-t border-border">
        <button onClick={save} disabled={saving || !dirty}
                className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </div>
  );
}