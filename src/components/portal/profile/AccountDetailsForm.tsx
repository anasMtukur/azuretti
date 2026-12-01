"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { ACCOUNT_FIELDS, type ProfileKind } from "@/lib/account";

interface Props {
  kind: ProfileKind;
  email: string;
  initialName: string;
  initialValues: Record<string, string>;
}

export function AccountDetailsForm({ kind, email, initialName, initialValues }: Props) {
  const router = useRouter();
  const { update } = useSession();
  const fields = ACCOUNT_FIELDS[kind];

  const [name,   setName]   = useState(initialName);
  const [values, setValues] = useState(initialValues);
  const [saving, setSaving] = useState(false);
  const [msg,    setMsg]    = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, ...values }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: "error", text: data.error ?? "Could not save." }); return; }

      try { await update({ name }); } catch { /* topbar name refreshes on next sign-in */ }
      router.refresh();
      setMsg({ type: "ok", text: "Your details have been saved." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 bg-white border border-border rounded-xl p-6">
      {msg && (
        <div role="status" className={`px-4 py-3 rounded-lg text-sm border ${
          msg.type === "ok" ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-600"
        }`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label htmlFor="acc-name" className="text-sm font-medium text-neutral-700">Full name *</label>
          <input id="acc-name" required value={name} onChange={(e) => { setName(e.target.value); setMsg(null); }} className="input w-full" />
        </div>
        <div className="space-y-1">
          <label htmlFor="acc-email" className="text-sm font-medium text-neutral-700">Email</label>
          <input id="acc-email" value={email} readOnly disabled className="input w-full bg-neutral-50 text-neutral-500" />
          <p className="text-xs text-neutral-400">This is your sign-in email and can't be changed here.</p>
        </div>

        {fields.map((f) => (
          <div key={f.key} className={`space-y-1 ${f.wide ? "sm:col-span-2" : ""}`}>
            <label htmlFor={`acc-${f.key}`} className="text-sm font-medium text-neutral-700">
              {f.label}{f.required && " *"}
            </label>
            <input
              id={`acc-${f.key}`}
              required={f.required}
              value={values[f.key] ?? ""}
              onChange={(e) => { setValues((v) => ({ ...v, [f.key]: e.target.value })); setMsg(null); }}
              className="input w-full"
            />
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-border">
        <button type="submit" disabled={saving}
                className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}