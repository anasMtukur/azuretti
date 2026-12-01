"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next,    setNext]    = useState("");
  const [confirm, setConfirm] = useState("");
  const [show,    setShow]    = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const tooShort = next.length > 0 && next.length < 8;
  const mismatch = confirm.length > 0 && next !== confirm;
  const canSubmit = !!current && next.length >= 8 && next === confirm && !saving;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ type: "error", text: data.error ?? "Could not change your password." }); return; }
      setCurrent(""); setNext(""); setConfirm("");
      setMsg({ type: "ok", text: "Your password has been changed." });
    } finally {
      setSaving(false);
    }
  }

  const type = show ? "text" : "password";

  return (
    <form onSubmit={submit} className="space-y-5 bg-white border border-border rounded-xl p-6 max-w-lg">
      {msg && (
        <div role="status" className={`px-4 py-3 rounded-lg text-sm border ${
          msg.type === "ok" ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-600"
        }`}>
          {msg.text}
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="pw-current" className="text-sm font-medium text-neutral-700">Current password</label>
        <input id="pw-current" type={type} autoComplete="current-password" value={current}
               onChange={(e) => setCurrent(e.target.value)} className="input w-full" />
      </div>

      <div className="space-y-1">
        <label htmlFor="pw-new" className="text-sm font-medium text-neutral-700">New password</label>
        <div className="relative">
          <input id="pw-new" type={type} autoComplete="new-password" value={next}
                 onChange={(e) => setNext(e.target.value)} placeholder="At least 8 characters"
                 className={`input w-full pr-10 ${tooShort ? "border-red-300" : ""}`} />
          <button type="button" onClick={() => setShow((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  aria-label={show ? "Hide passwords" : "Show passwords"}>
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {tooShort && <p className="text-xs text-red-500">Use at least 8 characters.</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="pw-confirm" className="text-sm font-medium text-neutral-700">Confirm new password</label>
        <input id="pw-confirm" type={type} autoComplete="new-password" value={confirm}
               onChange={(e) => setConfirm(e.target.value)}
               className={`input w-full ${mismatch ? "border-red-300" : ""}`} />
        {mismatch && <p className="text-xs text-red-500">The passwords don't match.</p>}
      </div>

      <div className="pt-2 border-t border-border">
        <button type="submit" disabled={!canSubmit}
                className="btn-primary px-6 py-2 text-sm disabled:opacity-60 inline-flex items-center gap-2">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Updating…" : "Update password"}
        </button>
      </div>
    </form>
  );
}