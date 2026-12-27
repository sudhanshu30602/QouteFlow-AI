"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import { getCustomers } from "@/lib/api/queries";
import type { Customer, CustomerInput, RfqDetail } from "@/lib/api/types";

export interface FormState {
  error?: string;
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

const readForm = (form: FormData): CustomerInput => ({
  name: field(form, "name"),
  contactName: field(form, "contactName") || null,
  email: field(form, "email") || null,
  phone: field(form, "phone") || null,
  address: field(form, "address") || null,
  taxId: field(form, "taxId") || null,
  notes: field(form, "notes") || null,
});

/** `rfqId` set: add the customer and link that RFQ to it in one step, then go back to the RFQ. */
export async function saveCustomer(
  target: { id: string } | { rfqId: string } | null,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  const body = readForm(form);
  if (target && "rfqId" in target) {
    const { error } = await attempt(
      api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(target.rfqId)}/customer`, { method: "POST", body }),
    );
    if (error) return { error: duplicateHint(error.code, error.message) };
    redirect(`/rfqs/${target.rfqId}`);
  }
  const { data, error } = await attempt(
    target
      ? api<Customer>(`/v1/customers/${encodeURIComponent(target.id)}`, { method: "PUT", body })
      : api<Customer>("/v1/customers", { method: "POST", body }),
  );
  if (error) return { error: duplicateHint(error.code, error.message) };
  redirect(`/customers/${data.id}`);
}

const duplicateHint = (code: string, message: string) =>
  code === "DUPLICATE_CUSTOMER" ? `${message}. Search for it on the Customers page instead of adding it again.` : message;

export async function setArchived(id: string, archived: boolean): Promise<{ error: string } | undefined> {
  const { error } = await attempt(
    api<Customer>(`/v1/customers/${encodeURIComponent(id)}/${archived ? "archive" : "restore"}`, { method: "POST", body: {} }),
  );
  if (error) return { error: error.message };
  refresh();
}

/** For linking an RFQ. Archived customers can't be newly linked, so they aren't offered. */
export async function searchCustomers(q: string): Promise<{ customers: Customer[]; error?: string }> {
  const { data, error } = await attempt(getCustomers({ q, limit: 10 }));
  return error ? { customers: [], error: error.message } : { customers: data.items };
}

/** `customerId` null unlinks. */
export async function linkCustomer(rfqId: string, customerId: string | null): Promise<{ error: string } | undefined> {
  const { error } = await attempt(
    api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(rfqId)}/customer`, { method: "PUT", body: { customerId } }),
  );
  if (error) return { error: error.message };
  refresh();
}
