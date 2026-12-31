"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { Product } from "@/lib/api/types";
import { saveProduct } from "./actions";

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProduct.bind(null, product?.id ?? null), {});
  // Controlled, because React clears uncontrolled fields after an action and the input must survive an error.
  const [values, setValues] = useState({
    sku: product?.sku ?? "",
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "",
    unit: product?.unit ?? "pcs",
    price: product?.price?.toString() ?? "",
    cost: product?.cost?.toString() ?? "",
    currency: product?.currency ?? "",
    leadTimeDays: product?.leadTimeDays?.toString() ?? "",
  });
  // The backend leaves the cost out for roles that can't see it. Only roles that can may add products.
  const showCost = !product || product.cost !== undefined;
  const [active, setActive] = useState(product?.active ?? true);
  const bind = (name: keyof typeof values) => ({
    id: name,
    name,
    value: values[name],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  return (
    <form action={action} className="grid gap-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="SKU" htmlFor="sku" hint="Your own code for this product.">
          <Input {...bind("sku")} required maxLength={100} aria-describedby="sku-hint" />
        </Field>
        <Field label="Category (optional)" htmlFor="category">
          <Input {...bind("category")} maxLength={100} />
        </Field>
      </div>
      <Field label="Name" htmlFor="name" hint="Include size and material, like “Ball valve 2 inch SS316”. Matching relies on it.">
        <Input {...bind("name")} required maxLength={300} aria-describedby="name-hint" />
      </Field>
      <Field label="Description (optional)" htmlFor="description" hint="Standards, grade, finish, pack size.">
        <Textarea {...bind("description")} rows={3} maxLength={2000} aria-describedby="description-hint" />
      </Field>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        <Field label="Unit" htmlFor="unit">
          <Input {...bind("unit")} required maxLength={50} />
        </Field>
        <Field label="Price (optional)" htmlFor="price">
          <Input {...bind("price")} inputMode="decimal" pattern="\d{1,10}(\.\d{1,4})?" title="A number like 12.5, without commas" />
        </Field>
        {showCost && (
          <Field label="Cost (optional)" htmlFor="cost" hint="What you pay per unit. Sales reps and viewers don't see it.">
            <Input {...bind("cost")} inputMode="decimal" pattern="\d{1,10}(\.\d{1,4})?" title="A number like 12.5, without commas" aria-describedby="cost-hint" />
          </Field>
        )}
        <Field label="Currency" htmlFor="currency">
          <Input
            {...bind("currency")}
            required={Boolean(values.price.trim() || values.cost.trim())}
            maxLength={3}
            pattern="[A-Za-z]{3}"
            title="A 3-letter code such as INR"
          />
        </Field>
        <Field label="Lead time, days" htmlFor="leadTimeDays">
          <Input {...bind("leadTimeDays")} inputMode="numeric" pattern="\d{1,4}" title="A whole number of days" />
        </Field>
      </div>
      <label className="flex items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          name="active"
          className="mt-0.5 size-4 accent-primary"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
        />
        <span>
          Active
          <span className="block text-xs text-muted-foreground">Inactive products are never suggested and can&apos;t be chosen.</span>
        </span>
      </label>
      <div className="flex gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : product ? "Save changes" : "Add product"}
        </Button>
        <Link href="/products" className={buttonVariants({ variant: "ghost", size: "lg" })}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
