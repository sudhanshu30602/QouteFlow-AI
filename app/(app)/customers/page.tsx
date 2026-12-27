import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { IfCan } from "@/components/if-can";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { attempt } from "@/lib/api/client";
import { getCustomers } from "@/lib/api/queries";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

type Search = Pick<PageProps<"/customers">, "searchParams">;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default function CustomersPage({ searchParams }: PageProps<"/customers">) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
        <IfCan permission="editCustomers">
          <Link href="/customers/new" className={buttonVariants({ size: "lg" })}>
            Add customer
          </Link>
        </IfCan>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Customers({ searchParams }: Search) {
  const params = await searchParams;
  const q = one(params.q)?.trim();
  const archived = one(params.status) === "archived";
  const status = archived ? "archived" : "active";
  const { data, error } = await attempt(getCustomers({ q, status, after: one(params.after) }));
  const tab = (value: "active" | "archived", label: string) => (
    <Link
      href={`/customers?${new URLSearchParams({ ...(q && { q }), ...(value === "archived" && { status: value }) })}`}
      aria-current={status === value ? "page" : undefined}
      className={cn(
        "rounded-md px-3 py-1.5 text-sm",
        status === value ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Form action="/customers" role="search" className="flex min-w-64 flex-1 gap-2">
          {archived && <input type="hidden" name="status" value="archived" />}
          <Input key={q} type="search" name="q" defaultValue={q} maxLength={200} placeholder="Name, contact, email or phone" aria-label="Search customers" />
          <Button type="submit" variant="outline" className="h-9">
            Search
          </Button>
        </Form>
        <nav aria-label="Customer status" className="flex gap-1">
          {tab("active", "Active")}
          {tab("archived", "Archived")}
        </nav>
      </div>
      {error ? (
        <Notice tone="error">{error.message}</Notice>
      ) : !data.items.length ? (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <p className="font-medium">
            {q ? `No ${archived ? "archived " : ""}customers match “${q}”` : archived ? "No archived customers" : "No customers yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {q
              ? "Try fewer words."
              : archived
                ? "Customers you archive are kept here, and stay on their old RFQs and quotes."
                : "Add customers here, or from an RFQ: open it and choose “Add as a new customer”."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label="Customers">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Customer</th>
                <th scope="col" className="px-4 py-2 font-medium">Contact</th>
                <th scope="col" className="px-4 py-2 font-medium">Phone</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">RFQs</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.items.map((c) => (
                <tr key={c.id} className="align-top">
                  <td className="px-4 py-3">
                    <Link href={`/customers/${c.id}`} className="font-medium underline-offset-4 hover:underline">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {c.contactName ?? <Missing />}
                    {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{c.phone ?? <Missing />}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.rfqCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.nextCursor && (
        <div>
          <Link
            href={`/customers?${new URLSearchParams({ ...(q && { q }), ...(archived && { status }), after: data.nextCursor })}`}
            className={buttonVariants({ variant: "outline" })}
          >
            More customers
          </Link>
        </div>
      )}
    </div>
  );
}

const Missing = () => <span className="text-muted-foreground italic">Not set</span>;
