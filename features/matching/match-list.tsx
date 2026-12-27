"use client";

import Link from "next/link";
import { useId, useState, useTransition, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { searchProducts } from "@/features/products/actions";
import { formatPrice } from "@/features/products/format";
import { formatNumber } from "@/features/rfqs/format";
import type { ItemMatch, Product, RfqItem, RfqMatches } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { decide, findProducts } from "./actions";

const isDecided = (m: ItemMatch) => m.status === "accepted" || m.status === "no_match";

export function MatchList({ rfqId, items, matches, readOnly }: {
  rfqId: string;
  items: RfqItem[];
  matches: RfqMatches;
  /** The RFQ is closed. */
  readOnly: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<{ error: string; noProducts: boolean }>();
  const decided = matches.items.filter(isDecided).length;
  const started = matches.items.some((m) => m.status !== "unmatched");
  const byItem = new Map(matches.items.map((m) => [m.itemId, m]));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        {!readOnly && decided < items.length && (
          <Button
            size="lg"
            variant={started ? "outline" : "default"}
            disabled={pending}
            onClick={() => {
              setFailure(undefined);
              startTransition(async () => {
                const result = await findProducts(rfqId);
                startTransition(() => setFailure(result));
              });
            }}
          >
            {pending ? "Finding products…" : started ? "Search again" : "Find products"}
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {pending
            ? "Comparing the items with your catalogue. This can take up to a minute."
            : `${decided} of ${items.length} ${items.length === 1 ? "item" : "items"} decided`}
        </p>
      </div>

      {failure && (
        <Notice tone="error">
          {failure.error}
          {failure.noProducts && (
            <Link href="/products" className="ml-1 font-medium underline underline-offset-2">
              Go to products
            </Link>
          )}
        </Notice>
      )}
      {matches.aiUnavailable && !pending && !readOnly && (
        <Notice tone="warning" title="The AI wasn't fully available for the last search">
          Better matches may be missing. Search again in a few minutes, or choose by hand.
        </Notice>
      )}

      {matches.productsNotIndexed > 0 && decided < items.length && !readOnly && (
        <Notice tone="info">
          {matches.productsNotIndexed} new or changed {matches.productsNotIndexed === 1 ? "product is" : "products are"} still being
          prepared for AI search. For the best matches, wait a few minutes and reload this page.
        </Notice>
      )}

      <ul className="grid gap-3">
        {items.map((item) => {
          const match = byItem.get(item.id);
          return match && <MatchRow key={item.id} rfqId={rfqId} item={item} match={match} disabled={pending} readOnly={readOnly} />;
        })}
      </ul>
    </div>
  );
}

function MatchRow({ rfqId, item, match, disabled, readOnly }: {
  rfqId: string;
  item: RfqItem;
  match: ItemMatch;
  disabled: boolean;
  readOnly: boolean;
}) {
  const [saving, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const busy = disabled || saving;
  const choose = (productId: string | null) => {
    setError(undefined);
    startTransition(async () => {
      const result = await decide(rfqId, item.id, productId);
      startTransition(() => {
        setError(result?.error);
        if (!result) setChoosing(false);
      });
    });
  };
  const list = (products: Product[]) => (
    <ProductOptions products={products} busy={busy} itemName={item.description} onChoose={choose} />
  );
  const { status, outcome, product, candidates } = match;
  const decided = isDecided(match);

  let body: ReactNode;
  if (status === "accepted" && product) {
    body = (
      <>
        <ProductInfo product={product} />
        {!product.active && !readOnly && (
          <p className="text-sm text-amber-800">This product is now inactive and can&apos;t be quoted. Choose another one.</p>
        )}
      </>
    );
  } else if (status === "no_match") {
    body = <p className="text-sm text-muted-foreground">Nothing in the catalogue fits.</p>;
  } else if (status === "unmatched") {
    body = <p className="text-sm text-muted-foreground">Not searched yet.</p>;
  } else if (outcome === "match" && product) {
    body = (
      <>
        <ProductInfo product={product} />
        <Reason match={match} />
      </>
    );
  } else if (outcome === "ambiguous") {
    body = (
      <>
        <p className="text-sm font-medium">Several products fit</p>
        <Reason match={match} />
        {!choosing && !readOnly && list(candidates)}
      </>
    );
  } else if (outcome === "unranked") {
    body = (
      <>
        <p className="text-sm font-medium">
          {candidates.length ? "Search results, not compared by AI" : "No search results, and AI search wasn't available"}
        </p>
        {!choosing && !readOnly && candidates.length > 0 && list(candidates)}
      </>
    );
  } else {
    body = (
      <>
        <p className="text-sm font-medium">Nothing in the catalogue seems to fit</p>
        <Reason match={match} />
      </>
    );
  }

  return (
    <li className={cn("grid gap-3 rounded-lg border p-4", !decided && !readOnly && status !== "unmatched" && "border-sky-300")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Requested</p>
          <p className="text-sm font-medium wrap-break-word">{item.description}</p>
          <p className="text-xs text-muted-foreground">
            {[item.quantity !== null && `${formatNumber(item.quantity)} ${item.unit ?? ""}`.trim(), item.productCode, ...item.specs]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <StatusTag match={match} readOnly={readOnly} />
      </div>
      {body}
      {error && <Notice tone="error">{error}</Notice>}
      {choosing && !readOnly && <Chooser candidates={candidates.filter((c) => c.id !== product?.id)} render={list} />}
      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          {status === "suggested" && outcome === "match" && product && !choosing && (
            <Button disabled={busy} aria-label={`Use ${product.sku} for ${item.description}`} onClick={() => choose(product.id)}>
              Use this product
            </Button>
          )}
          <Button
            variant="outline"
            disabled={busy}
            aria-expanded={choosing}
            aria-label={`${choosing ? "Close the product search for" : "Choose a product for"} ${item.description}`}
            onClick={() => setChoosing(!choosing)}
          >
            {choosing ? "Close" : decided ? "Change" : product ? "Choose another" : "Choose a product"}
          </Button>
          {status !== "no_match" && (
            <Button variant="ghost" disabled={busy} aria-label={`Nothing fits ${item.description}`} onClick={() => choose(null)}>
              Nothing fits
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function StatusTag({ match, readOnly }: { match: ItemMatch; readOnly: boolean }) {
  const [label, className] =
    match.status === "accepted"
      ? ["Chosen", "bg-emerald-100 text-emerald-900"]
      : match.status === "no_match"
        ? ["No product", "bg-muted text-muted-foreground"]
        : match.status === "suggested" && !readOnly
          ? ["Your decision", "bg-sky-100 text-sky-900"]
          : [match.status === "suggested" ? "Not decided" : "Not matched", "bg-muted text-muted-foreground"];
  return <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)}>{label}</span>;
}

const certainty = { high: "AI is confident", medium: "AI assumed something", low: "AI is guessing" };

function Reason({ match }: { match: ItemMatch }) {
  if (!match.reason) return null;
  return (
    <p className="text-sm text-muted-foreground">
      {match.source === "ai" && match.confidence && (
        <span className={cn("font-medium", match.confidence !== "high" && "text-amber-800")}>{certainty[match.confidence]}. </span>
      )}
      {match.reason}
    </p>
  );
}

function ProductInfo({ product: p }: { product: Product }) {
  return (
    <div className="min-w-0 text-sm">
      <p className="wrap-break-word">
        <span className="font-medium">{p.name}</span> <span className="text-muted-foreground">{p.sku}</span>
      </p>
      <p className="text-xs text-muted-foreground">
        {[p.description, `${formatPrice(p) ?? "No price set"} per ${p.unit}`].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}

function ProductOptions({ products, busy, itemName, onChoose }: {
  products: Product[];
  busy: boolean;
  itemName: string;
  onChoose: (id: string) => void;
}) {
  return (
    <ul className="divide-y rounded-lg border">
      {products.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
          <ProductInfo product={p} />
          <Button variant="outline" size="sm" disabled={busy} aria-label={`Use ${p.sku} for ${itemName}`} onClick={() => onChoose(p.id)}>
            Use
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** Shows the closest candidates until the person searches the catalogue. */
function Chooser({ candidates, render }: { candidates: Product[]; render: (products: Product[]) => ReactNode }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; products: Product[]; error?: string }>();
  const [searching, startTransition] = useTransition();
  const products = found ? found.products : candidates;
  return (
    <div className="grid gap-3">
      <form
        role="search"
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const query = q.trim();
          if (!query) return setFound(undefined);
          startTransition(async () => {
            const result = await searchProducts(query);
            startTransition(() => setFound({ q: query, ...result }));
          });
        }}
      >
        <label htmlFor={id} className="sr-only">
          Search the catalogue
        </label>
        <Input id={id} type="search" autoFocus maxLength={200} placeholder="SKU, name or size" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button type="submit" variant="outline" className="h-9" disabled={searching}>
          {searching ? "Searching…" : "Search"}
        </Button>
      </form>
      {found?.error && <Notice tone="error">{found.error}</Notice>}
      {products.length > 0 && render(products)}
      {found && !found.error && !products.length && (
        <p role="status" className="text-sm text-muted-foreground">
          No active products match “{found.q}”. Try fewer words.
        </p>
      )}
    </div>
  );
}
