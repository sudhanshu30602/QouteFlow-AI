"use server";

import { refresh } from "next/cache";
import { api, attempt } from "@/lib/api/client";
import type { Settings } from "@/lib/api/types";

export interface SettingsState {
  error?: string;
  saved?: boolean;
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function saveSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const body: Settings = {
    currency: field(form, "currency").toUpperCase() || null,
    defaultTaxRate: Number(field(form, "defaultTaxRate") || 0),
    maxDiscountPercent: Number(field(form, "maxDiscountPercent") || 0),
    ...(form.has("minMarginPercent") && {
      minMarginPercent: field(form, "minMarginPercent") ? Number(field(form, "minMarginPercent")) : null,
    }),
    quoteValidityDays: Number(field(form, "quoteValidityDays") || 0),
    approvalThreshold: field(form, "approvalThreshold") ? Number(field(form, "approvalThreshold").replace(/,/g, "")) : null,
    legalName: field(form, "legalName") || null,
    address: field(form, "address") || null,
    email: field(form, "email") || null,
    phone: field(form, "phone") || null,
    taxId: field(form, "taxId") || null,
  };
  const { error } = await attempt(api<Settings>("/v1/settings", { method: "PUT", body }));
  if (error) {
    return { error: error.code === "FORBIDDEN" ? "Only owners and admins can change settings." : error.message };
  }
  refresh();
  return { saved: true };
}
