"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { ReviewInput, RfqDetail, RfqHeaderValues, RfqItemValues, Span } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { saveReview } from "./actions";
import { AiRead, EditedTag } from "./edited";
import { SourceButton } from "./evidence";
import { sameText } from "./format";

/** Form state is text, so a half-typed number is never lost. */
const headerToForm = (v: RfqHeaderValues) => ({
  company: v.customer.company ?? "",
  contactName: v.customer.contactName ?? "",
  email: v.customer.email ?? "",
  phone: v.customer.phone ?? "",
  rfqReference: v.rfqReference ?? "",
  requestedDeliveryDate: v.requestedDeliveryDate ?? "",
  deliveryLocation: v.deliveryLocation ?? "",
  currency: v.currency ?? "",
  paymentTerms: v.paymentTerms ?? "",
  notes: v.notes ?? "",
});
const itemToForm = (v: RfqItemValues) => ({
  description: v.description,
  productCode: v.productCode ?? "",
  quantity: v.quantity?.toString() ?? "",
  unit: v.unit ?? "",
  targetPrice: v.targetPrice?.toString() ?? "",
  specs: v.specs.join("\n"),
});
type Header = ReturnType<typeof headerToForm>;
type ItemFields = ReturnType<typeof itemToForm>;
type Item = ItemFields & { key: string; id?: string; extractedIndex: number | null };

const emptyItem: ItemFields = { description: "", productCode: "", quantity: "", unit: "", targetPrice: "", specs: "" };
const orNull = (s: string) => s.trim() || null;
const toNumber = (s: string) => (s.trim() ? Number(s) : null);

export function ReviewForm({ rfq, onChange, onSaved, onCancel }: {
  rfq: RfqDetail;
  onChange: () => void;
  onSaved: (confirmed: boolean) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [header, setHeader] = useState(() => headerToForm(rfq));
  const [items, setItems] = useState<Item[]>(() =>
    rfq.items.map((i) => ({ ...itemToForm(i), key: i.id, id: i.id, extractedIndex: i.extractedIndex })),
  );
  const [answered, setAnswered] = useState<ReadonlySet<number>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<{ error: string; conflict: boolean }>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const changed = () => {
    setDirty(true);
    onChange();
  };
  const ai = rfq.extracted && headerToForm(rfq.extracted);
  const field = (name: keyof Header) => ({
    value: header[name],
    ai: ai ? ai[name] : undefined,
    source: rfq.evidence?.header[name],
    onValue: (value: string) => {
      setHeader((h) => ({ ...h, [name]: value }));
      changed();
    },
  });
  const updateItem = (key: string, change: Partial<ItemFields>) => {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...change } : i)));
    changed();
  };

  const keptIndexes = new Set(items.map((i) => i.extractedIndex));
  const removed = (rfq.extracted?.items ?? []).flatMap((item, index) => (keptIndexes.has(index) ? [] : [{ item, index }]));
  // Only until the removal is saved; after that the item no longer exists.
  const restore = (index: number) => {
    const original = rfq.items.find((i) => i.extractedIndex === index);
    if (!original) return;
    const item: Item = { ...itemToForm(original), key: original.id, id: original.id, extractedIndex: index };
    const position = rfq.items.indexOf(original);
    setItems((list) => {
      const next = list.findIndex((i) => !i.id || rfq.items.findIndex((r) => r.id === i.id) > position);
      return next === -1 ? [...list, item] : list.toSpliced(next, 0, item);
    });
    changed();
  };

  function submit(confirm: boolean) {
    setError(undefined);
    if (confirm) {
      const gap = formRef.current?.querySelector<HTMLElement>("[data-needed=true]");
      if (gap || !items.length) {
        setError({
          conflict: false,
          error: items.length
            ? "Fill in the marked fields to confirm. You can save a draft without them."
            : "Add at least one item to confirm. You can save a draft without one.",
        });
        gap?.focus();
        return;
      }
    }
    const input: ReviewInput = {
      updatedAt: rfq.updatedAt,
      confirm,
      customer: {
        company: orNull(header.company),
        contactName: orNull(header.contactName),
        email: orNull(header.email),
        phone: orNull(header.phone),
      },
      rfqReference: orNull(header.rfqReference),
      requestedDeliveryDate: orNull(header.requestedDeliveryDate),
      deliveryLocation: orNull(header.deliveryLocation),
      currency: orNull(header.currency),
      paymentTerms: orNull(header.paymentTerms),
      notes: orNull(header.notes),
      missingInfo: rfq.missingInfo.filter((_, i) => !answered.has(i)),
      items: items.map((i) => ({
        id: i.id,
        description: i.description.trim(),
        productCode: orNull(i.productCode),
        quantity: toNumber(i.quantity),
        unit: orNull(i.unit),
        targetPrice: toNumber(i.targetPrice),
        specs: i.specs.split("\n").map((s) => s.trim()).filter(Boolean),
      })),
    };
    startTransition(async () => {
      const failure = await saveReview(rfq.id, input);
      startTransition(() => {
        if (failure) return setError(failure);
        setDirty(false);
        onSaved(confirm);
      });
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        submit((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "confirm");
      }}
    >
      <fieldset disabled={pending} className="grid min-w-0 grid-cols-1 gap-8">
        {rfq.missingInfo.length > 0 && (
          <section>
            <h2 className="text-base font-semibold">Ask the customer</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              Tick a question once it&apos;s answered and you&apos;ve updated the details. It&apos;s removed when you save.
            </p>
            <ul className="grid gap-2 text-sm">
              {rfq.missingInfo.map((question, i) => (
                <li key={i}>
                  <label className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                      checked={answered.has(i)}
                      onChange={() => {
                        setAnswered((set) => {
                          const next = new Set(set);
                          if (!next.delete(i)) next.add(i);
                          return next;
                        });
                        changed();
                      }}
                    />
                    <span className={cn("min-w-0 wrap-break-word", answered.has(i) && "text-muted-foreground line-through")}>
                      {question}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-base font-semibold">Customer</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReviewField label="Company" needed maxLength={500} {...field("company")} />
            <ReviewField label="Contact" maxLength={500} {...field("contactName")} />
            <ReviewField label="Email" type="email" maxLength={320} {...field("email")} />
            <ReviewField label="Phone" type="tel" maxLength={500} {...field("phone")} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold">Items ({items.length})</h2>
          <ul className="grid gap-4">
            {items.map((item, n) => {
              const original = item.extractedIndex === null ? undefined : rfq.extracted?.items[item.extractedIndex];
              const aiItem = original && itemToForm(original);
              const evidence = item.extractedIndex === null ? undefined : rfq.evidence?.items[item.extractedIndex];
              const itemField = (name: keyof ItemFields) => ({
                value: item[name],
                ai: aiItem?.[name],
                source: name === "specs" ? undefined : evidence?.[name],
                place: `item ${n + 1}`,
                onValue: (value: string) => updateItem(item.key, { [name]: value }),
              });
              return (
                <li key={item.key} className="rounded-lg border p-4" aria-label={`Item ${n + 1}`}>
                  <div className="mb-3 flex min-h-7 items-center gap-2">
                    <h3 className="text-sm font-medium">Item {n + 1}</h3>
                    {!item.id && <EditedTag>New</EditedTag>}
                    {item.id && item.extractedIndex === null && <EditedTag>Added by hand</EditedTag>}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      aria-label={`Remove item ${n + 1}`}
                      onClick={() => {
                        setItems((list) => list.filter((i) => i.key !== item.key));
                        changed();
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="col-span-2 sm:col-span-4">
                      <ReviewField label="Description" required maxLength={2000} {...itemField("description")} />
                    </div>
                    <ReviewField
                      label="Quantity"
                      needed
                      inputMode="decimal"
                      pattern="\s*\d{1,10}(\.\d{1,3})?\s*"
                      title="A number like 1500 or 2.5, without commas"
                      {...itemField("quantity")}
                    />
                    <ReviewField label="Unit" needed maxLength={50} {...itemField("unit")} />
                    <ReviewField
                      label={`Target price${header.currency && ` (${header.currency})`}`}
                      inputMode="decimal"
                      pattern="\s*\d{1,10}(\.\d{1,4})?\s*"
                      title="A number like 12.5, without commas"
                      {...itemField("targetPrice")}
                    />
                    <ReviewField label="Product code" maxLength={500} {...itemField("productCode")} />
                    <div className="col-span-2 sm:col-span-4">
                      <ReviewField label="Specs, one per line" multiline {...itemField("specs")} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {removed.length > 0 && (
            <div className="mt-4 text-sm text-muted-foreground">
              <p>Removed items the AI read:</p>
              <ul className="mt-1 grid gap-1">
                {removed.map(({ item, index }) => (
                  <li key={index} className="flex flex-wrap items-center gap-2">
                    <span className="line-through">{item.description}</span>
                    {rfq.items.some((i) => i.extractedIndex === index) && (
                      <LinkButton onClick={() => restore(index)} aria-label={`Put back ${item.description}`}>
                        Put back
                      </LinkButton>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setItems((list) => [...list, { ...emptyItem, key: crypto.randomUUID(), extractedIndex: null }]);
              changed();
            }}
          >
            Add item
          </Button>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold">Terms</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReviewField label="Reference" maxLength={500} {...field("rfqReference")} />
            <ReviewField
              label="Currency"
              maxLength={3}
              pattern="[A-Z]{3}"
              title="A 3-letter code such as USD"
              {...field("currency")}
              onValue={(value) => field("currency").onValue(value.toUpperCase())}
            />
            <ReviewField label="Delivery date" type="date" {...field("requestedDeliveryDate")} />
            <ReviewField label="Delivery location" maxLength={500} {...field("deliveryLocation")} />
            <div className="sm:col-span-2">
              <ReviewField label="Payment terms" maxLength={500} {...field("paymentTerms")} />
            </div>
            <div className="sm:col-span-2">
              <ReviewField label="Notes" multiline {...field("notes")} />
            </div>
          </div>
        </section>

        {error && (
          <Notice tone="error">
            {error.error}
            {error.conflict && (
              <p className="mt-1">
                <LinkButton onClick={() => router.refresh()}>Load the latest version</LinkButton> (discards your changes here)
              </p>
            )}
          </Notice>
        )}

        {/* Draft comes first, so pressing Enter in a field never confirms. */}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" value="draft" variant="outline" size="lg">
            Save draft
          </Button>
          <Button type="submit" value="confirm" size="lg">
            Confirm details
          </Button>
          {onCancel && (
            <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <p role="status" className="text-sm text-muted-foreground">
            {pending ? "Saving…" : dirty && "Unsaved changes"}
          </p>
        </div>
      </fieldset>
    </form>
  );
}

function LinkButton(props: ComponentProps<"button">) {
  return <button type="button" className="rounded-sm font-medium underline underline-offset-2" {...props} />;
}

type ReviewFieldProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  label: string;
  value: string;
  /** What the AI read; undefined when a person added the item. */
  ai?: string;
  /** Where the AI's value is written; see SourceButton. */
  source?: Span | null;
  /** Tells same-named fields apart for screen readers. */
  place?: string;
  onValue: (value: string) => void;
  /** Must be filled in before confirming. */
  needed?: boolean;
  multiline?: boolean;
};

function ReviewField({ label, value, ai, source, place, onValue, needed, multiline, ...input }: ReviewFieldProps) {
  const id = useId();
  const empty = !value.trim();
  const edited = ai !== undefined && !sameText(ai, value);
  let hint: ReactNode;
  if (needed && empty) hint = <span className="text-xs text-amber-800">Needed to confirm</span>;
  const shared = {
    id,
    value,
    "aria-describedby": hint || edited ? `${id}-hint` : undefined,
    "data-needed": Boolean(hint),
    className: hint ? "border-amber-500 bg-amber-50" : undefined,
  };
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <SourceButton label={place ? `${label}, ${place},` : label} span={source} quiet={label === "Unit"} />
      </div>
      {multiline ? (
        <Textarea {...shared} rows={Math.min(8, value.split("\n").length + 1)} onChange={(e) => onValue(e.target.value)} />
      ) : (
        <Input {...input} {...shared} autoComplete="off" onChange={(e) => onValue(e.target.value)} />
      )}
      {(hint || edited) && (
        <div id={`${id}-hint`}>
          {hint}
          {edited && (
            <AiRead value={ai}>
              <LinkButton aria-label={`Undo edit of ${label}`} onClick={() => onValue(ai)}>
                Undo
              </LinkButton>
            </AiRead>
          )}
        </div>
      )}
    </div>
  );
}
