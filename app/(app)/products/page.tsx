import type { Metadata } from "next";
import { IfCan } from "@/components/if-can";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCost, formatPrice } from "@/features/products/format";
import { attempt } from "@/lib/api/client";
import { getProducts } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Products" };

type Search = Pick<PageProps<"/products">, "searchParams">;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <IfCan permission="editCatalogue">
        <div className="flex gap-2">
          <Link href="/products/import" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Import CSV
          </Link>
          <Link href="/products/new" className={buttonVariants({ size: "lg" })}>
            Add product
          </Link>
        </div>
        </IfCan>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Catalogue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Catalogue({ searchParams }: Search) {
  const params = await searchParams;
  const q = one(params.q)?.trim();
  const added = one(params.added);
  const updated = one(params.updated);
  const { data, error } = await attempt(getProducts({ q, after: one(params.after) }));

  // The backend leaves costs out for roles that can't see them.
  const showCost = data?.items.some((p) => p.cost !== undefined) ?? false;

  return (
    <div className="grid gap-4">
      {added && updated && /^\d+$/.test(added + updated) && (
        <Notice tone="info">
          Import finished: {added} added, {updated} updated.
        </Notice>
      )}
      <Form action="/products" role="search" className="flex gap-2">
        <Input key={q} type="search" name="q" defaultValue={q} maxLength={200} placeholder="SKU, name or size" aria-label="Search products" />
        <Button type="submit" variant="outline" className="h-9">
          Search
        </Button>
      </Form>
      {error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : !data.items.length ? (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <p className="font-medium">{q ? `No products match “${q}”` : "No products yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {q ? "Try fewer words." : "Add your catalogue, so requested items can be matched to what you sell."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label="Products">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">SKU</th>
                <th scope="col" className="px-4 py-2 font-medium">Product</th>
                <th scope="col" className="px-4 py-2 font-medium">Unit</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Price</th>
                {showCost && <th scope="col" className="px-4 py-2 text-right font-medium">Cost</th>}
                <th scope="col" className="px-4 py-2 text-right font-medium">Lead time</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.items.map((p) => (
                <tr key={p.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/products/${p.id}`} className="font-medium underline-offset-4 hover:underline">
                      {p.sku}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {p.name}
                    {!p.active && (
                      <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Inactive</span>
                    )}
                    {p.description && <p className="text-xs text-muted-foreground">{p.description}</p>}
                  </td>
                  <td className="px-4 py-3">{p.unit}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{formatPrice(p) ?? <Missing />}</td>
                  {showCost && <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{formatCost(p) ?? <Missing />}</td>}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {p.leadTimeDays === null ? <Missing /> : `${p.leadTimeDays} ${p.leadTimeDays === 1 ? "day" : "days"}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.nextCursor && (
        <div>
          <Link
            href={`/products?${new URLSearchParams({ ...(q && { q }), after: data.nextCursor })}`}
            className={buttonVariants({ variant: "outline" })}
          >
            More products
          </Link>
        </div>
      )}
    </div>
  );
}

const Missing = () => <span className="text-muted-foreground italic">Not set</span>;
