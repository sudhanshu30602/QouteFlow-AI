"use server";

import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import { getProducts } from "@/lib/api/queries";
import type { Product } from "@/lib/api/types";

export interface FormState {
  error?: string;
  problems?: string[];
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const number = (value: string) => (value ? Number(value) : null);

export async function saveProduct(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  const body = {
    sku: field(form, "sku"),
    name: field(form, "name"),
    description: field(form, "description") || null,
    category: field(form, "category") || null,
    unit: field(form, "unit"),
    price: number(field(form, "price")),
    ...(form.has("cost") && { cost: number(field(form, "cost")) }),
    currency: field(form, "currency").toUpperCase() || null,
    leadTimeDays: number(field(form, "leadTimeDays")),
    active: form.get("active") === "on",
  };
  const { error } = await attempt(
    id
      ? api<Product>(`/v1/products/${encodeURIComponent(id)}`, { method: "PUT", body })
      : api<Product>("/v1/products", { method: "POST", body }),
  );
  if (error) return { error: error.message };
  redirect(`/products?${new URLSearchParams({ q: body.sku })}`);
}

export async function importProducts(_prev: FormState, form: FormData): Promise<FormState> {
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a CSV file first." };
  let csv: string;
  try {
    csv = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return { error: "This isn't a UTF-8 text file. In Excel, save it as “CSV UTF-8”." };
  }
  const { data, error } = await attempt(
    api<{ created: number; updated: number }>("/v1/products/import", { method: "POST", body: { csv } }),
  );
  if (error) {
    return error.details.length
      ? { error: "Nothing was imported. Fix these lines and try again:", problems: error.details }
      : { error: error.message };
  }
  redirect(`/products?${new URLSearchParams({ added: String(data.created), updated: String(data.updated) })}`);
}

/** For choosing a product by hand. Inactive products can't be chosen. */
export async function searchProducts(q: string): Promise<{ products: Product[]; error?: string }> {
  const { data, error } = await attempt(getProducts({ q, active: true, limit: 10 }));
  return error ? { products: [], error: error.message } : { products: data.items };
}
