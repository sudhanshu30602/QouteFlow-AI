"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { Customer, CustomerInput } from "@/lib/api/types";
import { saveCustomer } from "./actions";

/**
 * Adds or edits a customer. With `rfqId`, adds one from that RFQ's details and links the RFQ to it.
 */
export function CustomerForm({ customer, rfqId, initial }: {
  customer?: Customer;
  rfqId?: string;
  initial?: Partial<CustomerInput>;
}) {
  const target = customer ? { id: customer.id } : rfqId ? { rfqId } : null;
  const [state, action, pending] = useActionState(saveCustomer.bind(null, target), {});
  const from = customer ?? initial ?? {};
  // Controlled, because React clears uncontrolled fields after an action and the input must survive an error.
  const [values, setValues] = useState({
    name: from.name ?? "",
    contactName: from.contactName ?? "",
    email: from.email ?? "",
    phone: from.phone ?? "",
    address: from.address ?? "",
    taxId: from.taxId ?? "",
    notes: from.notes ?? "",
  });
  const bind = (name: keyof typeof values) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });
  const cancel = customer ? `/customers/${customer.id}` : rfqId ? `/rfqs/${rfqId}` : "/customers";

  return (
    <form action={action} className="grid gap-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Company name"
        htmlFor="name"
        hint="Use the registered name. Names that differ only in capitals, spaces or punctuation count as the same customer."
      >
        <Input {...bind("name")} required maxLength={300} aria-describedby="name-hint" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Contact (optional)" htmlFor="contactName">
          <Input {...bind("contactName")} maxLength={200} autoComplete="off" />
        </Field>
        <Field label="Email (optional)" htmlFor="email">
          <Input {...bind("email")} type="email" maxLength={320} autoComplete="off" />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone">
          <Input {...bind("phone")} type="tel" maxLength={50} autoComplete="off" />
        </Field>
        <Field label="Tax ID (optional)" htmlFor="taxId" hint="GSTIN, VAT or similar. Printed on quotes.">
          <Input {...bind("taxId")} maxLength={100} aria-describedby="taxId-hint" />
        </Field>
      </div>
      <Field label="Address (optional)" htmlFor="address" hint="Billing or registered address. Printed on quotes.">
        <Textarea {...bind("address")} rows={3} maxLength={1000} aria-describedby="address-hint" />
      </Field>
      <Field label="Notes (optional)" htmlFor="notes" hint="For your team only, never printed.">
        <Textarea {...bind("notes")} rows={3} maxLength={5000} aria-describedby="notes-hint" />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : customer ? "Save changes" : rfqId ? "Add and link" : "Add customer"}
        </Button>
        <Link href={cancel} className={buttonVariants({ variant: "ghost", size: "lg" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
