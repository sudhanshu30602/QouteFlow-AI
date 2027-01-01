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
  const body: Omit<Settings, "logoId"> = {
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

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/** Saves the chosen picture, or removes the logo. The backend checks what the file really is. */
export async function saveLogo(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  let data: string | null = null;
  if (!form.has("remove")) {
    const file = form.get("logo");
    if (!(file instanceof File) || !file.size) return { error: "Choose an image first." };
    if (file.size > MAX_LOGO_BYTES) return { error: "The logo is larger than 2 MB." };
    data = Buffer.from(await file.arrayBuffer()).toString("base64");
  }
  const { error } = await attempt(api("/v1/settings/logo", { method: "PUT", body: { data } }));
  if (error) {
    return { error: error.code === "FORBIDDEN" ? "Only owners and admins can change the logo." : error.message };
  }
  refresh();
  return { saved: true };
}
