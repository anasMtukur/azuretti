"use client";

import { useState } from "react";
import { User, Package, KeyRound } from "lucide-react";
import type { ProfileKind } from "@/lib/account";
import { AccountDetailsForm } from "./AccountDetailsForm";
import { CommodityPreferencesForm } from "./CommodityPreferencesForm";
import { ChangePasswordForm } from "./ChangePasswordForm";

// Add a new tab here (and its panel below) when there's something to put in it.
const ALL_TABS = [
  { id: "account",     label: "Account details",       icon: User,     needsProfile: false },
  { id: "commodities", label: "Commodity preferences", icon: Package,  needsProfile: true  },
  { id: "password",    label: "Change password",       icon: KeyRound, needsProfile: false },
] as const;

type TabId = (typeof ALL_TABS)[number]["id"];

interface Props {
  kind: ProfileKind;
  email: string;
  name: string;
  values: Record<string, string>;
  commodities: { id: string; name: string; category: string }[];
  selectedIds: string[];
  initialTab?: string;
}

export function ProfileTabs({ kind, email, name, values, commodities, selectedIds, initialTab }: Props) {
  const tabs = ALL_TABS.filter((t) => !t.needsProfile || kind !== "none");
  const [tab, setTab] = useState<TabId>(
    tabs.some((t) => t.id === initialTab) ? (initialTab as TabId) : "account"
  );

  function select(id: TabId) {
    setTab(id);
    window.history.replaceState(null, "", `?tab=${id}`); // keeps the tab linkable
  }

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Profile sections" className="flex gap-1 border-b border-border overflow-x-auto overflow-y-hidden">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => select(id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === id
                ? "border-primary text-primary"
                : "border-transparent text-neutral-500 hover:text-neutral-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "account" && (
          <AccountDetailsForm kind={kind} email={email} initialName={name} initialValues={values} />
        )}
        {tab === "commodities" && (
          <CommodityPreferencesForm commodities={commodities} selectedIds={selectedIds} />
        )}
        {tab === "password" && <ChangePasswordForm />}
      </div>
    </div>
  );
}