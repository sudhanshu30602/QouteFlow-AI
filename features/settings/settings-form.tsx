"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { Settings } from "@/lib/api/types";
import { saveSettings } from "./actions";

export function SettingsForm({ settings, canEdit }: { settings: Settings; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveSettings, {});
  // Controlled, so values survive a failed save.
  const [values, setValues] = useState({
    currency: settings.currency ?? "",
    defaultTaxRate: String(settings.defaultTaxRate),
    maxDiscountPercent: String(settings.maxDiscountPercent),
    minMarginPercent: settings.minMarginPercent?.toString() ?? "",
    quoteValidityDays: String(settings.quoteValidityDays),
    approvalThreshold: settings.approvalThreshold === null ? "" : String(settings.approvalThreshold),
    legalName: settings.legalName ?? "",
    address: settings.address ?? "",
    email: settings.email ?? "",
    phone: settings.phone ?? "",
    taxId: settings.taxId ?? "",
  });
  const bind = (name: keyof typeof values) => ({
    id: name,
    name,
    value: values[name],
    disabled: !canEdit,
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });
  const percent = { inputMode: "decimal" as const, pattern: "\\d{1,3}(\\.\\d{1,2})?", title: "A number from 0 to 100, at most 2 decimals" };

  return (
    <form action={action} className="grid max-w-2xl gap-8">
      {!canEdit && <Notice tone="info">Only the workspace owner can change these settings.</Notice>}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && <Notice tone="info">Settings saved. Quotes already created keep the values they were made with.</Notice>}

      <fieldset className="grid gap-5">
        <legend className="mb-3 text-base font-semibold">Pricing</legend>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Field label="Currency" htmlFor="currency" hint="e.g. INR, USD">
            <Input {...bind("currency")} required maxLength={3} pattern="[A-Za-z]{3}" title="A 3-letter code such as INR" aria-describedby="currency-hint" />
          </Field>
          <Field label="Default tax %" htmlFor="defaultTaxRate" hint="Can be changed per line">
            <Input {...bind("defaultTaxRate")} required {...percent} aria-describedby="defaultTaxRate-hint" />
          </Field>
          <Field label="Max discount %" htmlFor="maxDiscountPercent" hint="Bigger line discounts need approval">
            <Input {...bind("maxDiscountPercent")} required {...percent} aria-describedby="maxDiscountPercent-hint" />
          </Field>
          {settings.minMarginPercent !== undefined && (
            <Field label="Min margin %" htmlFor="minMarginPercent" hint="Lines below it, or without a known cost, need approval. Blank = not checked">
              <Input {...bind("minMarginPercent")} {...percent} aria-describedby="minMarginPercent-hint" />
            </Field>
          )}
          <Field label="Valid for, days" htmlFor="quoteValidityDays">
            <Input {...bind("quoteValidityDays")} required inputMode="numeric" pattern="\d{1,3}" title="1 to 365 days" />
          </Field>
          <Field label="Approval needed from" htmlFor="approvalThreshold" hint="Quote total, in the workspace currency. Blank = no limit">
            <Input {...bind("approvalThreshold")} inputMode="decimal" pattern="[\d,]*(\.\d{1,3})?" title="An amount like 500000" aria-describedby="approvalThreshold-hint" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className="mb-1 text-base font-semibold">Your company, as printed on quotes</legend>
        <p className="-mt-3 text-sm text-muted-foreground">The legal name is needed to issue a quote.</p>
        <Field label="Legal name" htmlFor="legalName">
          <Input {...bind("legalName")} maxLength={200} />
        </Field>
        <Field label="Address" htmlFor="address">
          <Textarea {...bind("address")} rows={3} maxLength={1000} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Email" htmlFor="email">
            <Input {...bind("email")} type="email" maxLength={200} />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input {...bind("phone")} maxLength={50} />
          </Field>
          <Field label="Tax ID" htmlFor="taxId" hint="e.g. GSTIN or VAT number">
            <Input {...bind("taxId")} maxLength={50} aria-describedby="taxId-hint" />
          </Field>
        </div>
      </fieldset>

      {canEdit && (
        <div>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      )}
    </form>
  );
}
