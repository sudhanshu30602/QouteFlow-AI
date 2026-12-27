"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { Customer, RfqDetail } from "@/lib/api/types";
import { linkCustomer, searchCustomers } from "./actions";

const REASONS = { same_name: "same name", same_email: "same email" } as const;

/** Links an RFQ to a customer record. Suggestions only propose: a person always chooses. */
export function CustomerPicker({ rfq, canLink, canAdd }: { rfq: RfqDetail; canLink: boolean; canAdd: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [changing, setChanging] = useState(false);
  const linked = rfq.linkedCustomer;

  const link = (customerId: string | null) => {
    setError(undefined);
    startTransition(async () => {
      const result = await linkCustomer(rfq.id, customerId);
      startTransition(() => {
        setError(result?.error);
        if (!result) setChanging(false);
      });
    });
  };

  if (linked && !changing) {
    return (
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            Customer:{" "}
            <Link href={`/customers/${linked.id}`} className="font-medium underline-offset-4 hover:underline">
              {linked.name}
            </Link>
            {linked.archived && (
              <span className="ml-2 rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Archived</span>
            )}
          </span>
          {canLink && (
            <span className="flex gap-1">
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => setChanging(true)}>
                Change
              </Button>
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => link(null)}>
                {pending ? "Saving…" : "Unlink"}
              </Button>
            </span>
          )}
        </div>
        {error && <Notice tone="error">{error}</Notice>}
      </div>
    );
  }

  if (!canLink) {
    return <p className="text-sm text-muted-foreground">Not linked to a customer yet.</p>;
  }

  return (
    <div className="grid gap-3 rounded-lg border p-4">
      <div>
        <p className="text-sm font-medium">{linked ? "Link to another customer" : "Which customer is this?"}</p>
        <p className="text-xs text-muted-foreground">
          Linking keeps this RFQ in the customer&apos;s history. Quotes then use the customer&apos;s registered name, address and tax ID.
        </p>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {!linked && rfq.suggestedCustomers.length > 0 && (
        <ul className="grid gap-2" aria-label="Possible matches">
          {rfq.suggestedCustomers.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 text-sm">
              <Button size="sm" disabled={pending} onClick={() => link(c.id)}>
                Link to {c.name}
              </Button>
              <span className="text-xs text-muted-foreground">Existing customer with the {REASONS[c.reason]}</span>
            </li>
          ))}
        </ul>
      )}
      <Search pending={pending} onPick={(c) => link(c.id)} />
      <div className="flex flex-wrap gap-2">
        {canAdd && (
          <Link href={`/customers/new?rfq=${rfq.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {rfq.customer.company ? `Add “${rfq.customer.company}” as a new customer` : "Add a new customer"}
          </Link>
        )}
        {linked && (
          <Button variant="ghost" size="sm" onClick={() => setChanging(false)}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}

function Search({ pending, onPick }: { pending: boolean; onPick: (c: Customer) => void }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [searching, startSearch] = useTransition();
  const [found, setFound] = useState<{ q: string; customers: Customer[]; error?: string }>();
  return (
    <div className="grid gap-2">
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const query = q.trim();
          if (!query) return setFound(undefined);
          startSearch(async () => {
            const result = await searchCustomers(query);
            startSearch(() => setFound({ q: query, ...result }));
          });
        }}
      >
        <label htmlFor={id} className="sr-only">
          Search customers
        </label>
        <Input id={id} type="search" maxLength={200} placeholder="Name, contact, email or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" variant="outline" className="h-9" disabled={searching}>
          {searching ? "Searching…" : "Search"}
        </Button>
      </form>
      {found?.error && <Notice tone="error">{found.error}</Notice>}
      {found && !found.error && (
        found.customers.length ? (
          <ul className="divide-y rounded-lg border">
            {found.customers.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[c.contactName, c.email].filter(Boolean).join(" · ") || "No contact details"}
                  </span>
                </span>
                <Button size="sm" variant="outline" disabled={pending} onClick={() => onPick(c)}>
                  Link
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            No customers match “{found.q}”. Archived customers aren&apos;t shown.
          </p>
        )
      )}
    </div>
  );
}
