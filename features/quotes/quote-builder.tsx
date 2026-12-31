"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { ChargeInput, LineAmounts, PricePreview, QuoteCosts, QuoteDetail, QuoteLineInput, Totals } from "@/lib/api/types";
import { issueQuote, previewPrices, saveDraft, submitForApproval, type ActionError } from "./actions";
import { ApprovalHistory } from "./approval-panel";
import { formatMoney } from "./format";
import { LineMargin, MarginSummary } from "./margins";
import { TotalsTable } from "./totals-table";

type LineRow = Omit<QuoteLineInput, "quantity" | "unitPrice" | "discountPercent" | "taxRate"> & {
  key: string;
  quantity: string;
  unitPrice: string;
  discountPercent: string;
  taxRate: string;
};
type ChargeRow = { key: string; label: string; amount: string; taxRate: string };

let nextKey = 0;
const newKey = () => `new-${nextKey++}`;
const str = (n: number | null) => (n === null ? "" : String(n));

/** Reads a number field. Blank gives `blank`, or a problem when the field is required. */
function readNumber(value: string, blank: number | null | "required", label: string, problems: string[]) {
  const v = value.trim().replace(/,/g, "");
  if (!v) {
    if (blank === "required") problems.push(`${label} is missing`);
    return blank === "required" ? null : blank;
  }
  if (!/^\d+(\.\d+)?$/.test(v)) {
    problems.push(`${label} must be a number like 12.5`);
    return null;
  }
  return Number(v);
}

function toInput(lines: LineRow[], charges: ChargeRow[]) {
  const problems: string[] = [];
  const outLines = lines.map((l, i): QuoteLineInput => {
    const n = `Line ${i + 1}`;
    if (!l.description.trim()) problems.push(`${n}: description is missing`);
    if (!l.unit.trim()) problems.push(`${n}: unit is missing`);
    return {
      rfqItemId: l.rfqItemId,
      productId: l.productId,
      sku: l.sku,
      description: l.description,
      unit: l.unit,
      quantity: readNumber(l.quantity, "required", `${n} quantity`, problems) ?? 0,
      unitPrice: readNumber(l.unitPrice, null, `${n} unit price`, problems),
      discountPercent: readNumber(l.discountPercent, 0, `${n} discount`, problems) ?? 0,
      taxRate: readNumber(l.taxRate, 0, `${n} tax`, problems) ?? 0,
    };
  });
  const outCharges = charges.map((c, i): ChargeInput => {
    if (!c.label.trim()) problems.push(`Charge ${i + 1}: name is missing`);
    return {
      label: c.label,
      amount: readNumber(c.amount, "required", `Charge ${i + 1} amount`, problems) ?? 0,
      taxRate: readNumber(c.taxRate, 0, `Charge ${i + 1} tax`, problems) ?? 0,
    };
  });
  return { input: { lines: outLines, charges: outCharges }, problems };
}

export function QuoteBuilder({ quote, costs, defaultTaxRate }: {
  quote: QuoteDetail;
  /** null for roles that can't see costs. */
  costs: QuoteCosts | null;
  defaultTaxRate: number;
}) {
  const v = quote.current;
  const digits = v.pricingRules.minorDigits;
  const money = (n: number | null) => formatMoney(n, v.currency, digits);

  const [lines, setLines] = useState<LineRow[]>(() =>
    v.lines.map((l) => ({
      key: l.id,
      rfqItemId: l.rfqItemId,
      productId: l.productId,
      sku: l.sku,
      description: l.description,
      unit: l.unit,
      quantity: str(l.quantity),
      unitPrice: str(l.unitPrice),
      discountPercent: str(l.discountPercent),
      taxRate: str(l.taxRate),
    })),
  );
  const [charges, setCharges] = useState<ChargeRow[]>(() =>
    v.charges.map((c) => ({ key: newKey(), label: c.label, amount: str(c.amount), taxRate: str(c.taxRate) })),
  );
  const [terms, setTerms] = useState({
    validUntil: v.validUntil ?? "",
    deliveryEstimate: v.deliveryEstimate ?? "",
    paymentTerms: v.paymentTerms ?? "",
    notes: v.notes ?? "",
    exclusions: v.exclusions ?? "",
  });
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState<{
    lines: (LineAmounts | null)[];
    totals: Totals;
    charges: PricePreview["charges"];
    approvalReasons: string[];
    costs: QuoteCosts | null;
  }>({
    lines: v.lines,
    charges: v.charges,
    totals: v.totals,
    approvalReasons: v.approval.reasons,
    costs,
  });
  const [previewError, setPreviewError] = useState<string>();
  const [result, setResult] = useState<ActionError>();
  const [pending, start] = useTransition();

  const { input, problems } = toInput(lines, charges);
  const inputKey = JSON.stringify(input);

  // Totals come from the backend's pricing code, never from this screen.
  const request = useRef(0);
  useEffect(() => {
    if (!dirty || problems.length) return;
    const id = ++request.current;
    const timer = setTimeout(async () => {
      const res = await previewPrices(quote.id, JSON.parse(inputKey));
      if (id !== request.current) return; // a newer edit is on its way
      if ("data" in res) {
        setPreview(res.data);
        setPreviewError(undefined);
      } else setPreviewError(res.error);
    }, 400);
    return () => clearTimeout(timer);
  }, [inputKey, dirty, problems.length, quote.id]);

  const touch = () => {
    setDirty(true);
    setResult(undefined);
  };
  const editLine = (key: string, change: Partial<LineRow>) => {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...change } : l)));
    touch();
  };
  const editCharge = (key: string, change: Partial<ChargeRow>) => {
    setCharges((cs) => cs.map((c) => (c.key === key ? { ...c, ...change } : c)));
    touch();
  };
  const editTerm = (name: keyof typeof terms) => ({
    id: name,
    value: terms[name],
    onChange: (e: { target: { value: string } }) => {
      setTerms((t) => ({ ...t, [name]: e.target.value }));
      touch();
    },
  });

  const save = () =>
    start(async () => {
      const res = await saveDraft(quote.id, {
        updatedAt: v.updatedAt,
        validUntil: terms.validUntil || null,
        deliveryEstimate: terms.deliveryEstimate.trim() || null,
        paymentTerms: terms.paymentTerms.trim() || null,
        notes: terms.notes.trim() || null,
        exclusions: terms.exclusions.trim() || null,
        ...input,
      });
      setResult(res);
    });
  const issue = () => start(async () => setResult(await issueQuote(quote.id, v.updatedAt)));
  const submit = () => start(async () => setResult(await submitForApproval(quote.id, v.updatedAt)));
  // Saved reasons decide the button; live ones (while editing) only warn.
  const needsApproval = v.approval.reasons.length > 0;
  const reasons = dirty ? preview.approvalReasons : v.approval.reasons;

  const showProblems = dirty && problems.length > 0;
  const unpriced = preview.totals.unpricedLines;

  return (
    <div className="grid gap-8">
      <section>
        <h2 className="mb-3 text-base font-semibold">Lines</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[56rem] text-sm">
            <thead className="bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="w-8 px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Item</th>
                <th className="w-24 px-3 py-2 font-medium">Qty</th>
                <th className="w-20 px-3 py-2 font-medium">Unit</th>
                <th className="w-28 px-3 py-2 font-medium">Unit price</th>
                <th className="w-20 px-3 py-2 font-medium">Disc. %</th>
                <th className="w-20 px-3 py-2 font-medium">Tax %</th>
                <th className="w-32 px-3 py-2 text-right font-medium">Amount</th>
                <th className="w-10 px-1 py-2">
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const n = `Line ${i + 1}`;
                const amounts = preview.lines[i];
                return (
                  <tr key={l.key} className="border-t align-top">
                    <td className="px-3 py-2.5 text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2">
                      <Input
                        aria-label={`${n} description`}
                        value={l.description}
                        maxLength={2000}
                        onChange={(e) => editLine(l.key, { description: e.target.value })}
                      />
                      {l.sku && <p className="mt-1 text-xs text-muted-foreground">SKU {l.sku}</p>}
                      {!l.productId && <p className="mt-1 text-xs text-muted-foreground">Not from the catalogue</p>}
                    </td>
                    <td className="px-3 py-2">
                      <Input aria-label={`${n} quantity`} inputMode="decimal" value={l.quantity} onChange={(e) => editLine(l.key, { quantity: e.target.value })} />
                    </td>
                    <td className="px-3 py-2">
                      <Input aria-label={`${n} unit`} value={l.unit} maxLength={50} onChange={(e) => editLine(l.key, { unit: e.target.value })} />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        aria-label={`${n} unit price`}
                        inputMode="decimal"
                        placeholder="Price"
                        value={l.unitPrice}
                        aria-invalid={!l.unitPrice.trim() || undefined}
                        onChange={(e) => editLine(l.key, { unitPrice: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input aria-label={`${n} discount %`} inputMode="decimal" value={l.discountPercent} onChange={(e) => editLine(l.key, { discountPercent: e.target.value })} />
                    </td>
                    <td className="px-3 py-2">
                      <Input aria-label={`${n} tax %`} inputMode="decimal" value={l.taxRate} onChange={(e) => editLine(l.key, { taxRate: e.target.value })} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {amounts?.net == null ? <span className="text-amber-700">not priced</span> : money(amounts.net)}
                      {amounts?.net != null && <LineMargin costs={preview.costs} index={i} />}
                    </td>
                    <td className="px-1 py-1.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove line ${i + 1}`}
                        onClick={() => {
                          setLines((ls) => ls.filter((x) => x.key !== l.key));
                          touch();
                        }}
                      >
                        ×
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {charges.map((c, i) => (
                <tr key={c.key} className="border-t bg-muted/20 align-top">
                  <td className="px-3 py-2.5 text-muted-foreground">+</td>
                  <td className="px-3 py-2" colSpan={4}>
                    <Input aria-label={`Charge ${i + 1} name`} placeholder="e.g. Freight" value={c.label} maxLength={100} onChange={(e) => editCharge(c.key, { label: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <Input aria-label={`Charge ${i + 1} amount`} inputMode="decimal" placeholder="Amount" value={c.amount} onChange={(e) => editCharge(c.key, { amount: e.target.value })} />
                  </td>
                  <td className="px-3 py-2">
                    <Input aria-label={`Charge ${i + 1} tax %`} inputMode="decimal" value={c.taxRate} onChange={(e) => editCharge(c.key, { taxRate: e.target.value })} />
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{preview.charges[i] ? money(Number(c.amount) || 0) : ""}</td>
                  <td className="px-1 py-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove charge ${i + 1}`}
                      onClick={() => {
                        setCharges((cs) => cs.filter((x) => x.key !== c.key));
                        touch();
                      }}
                    >
                      ×
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setLines((ls) => [
                ...ls,
                { key: newKey(), rfqItemId: null, productId: null, sku: null, description: "", unit: "pcs", quantity: "1", unitPrice: "", discountPercent: "0", taxRate: String(defaultTaxRate) },
              ]);
              touch();
            }}
          >
            Add line
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setCharges((cs) => [...cs, { key: newKey(), label: "", amount: "", taxRate: String(defaultTaxRate) }]);
              touch();
            }}
          >
            Add charge
          </Button>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="grid content-start gap-5">
          <h2 className="text-base font-semibold">Terms</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Valid until" htmlFor="validUntil">
              <Input type="date" {...editTerm("validUntil")} />
            </Field>
            <Field label="Delivery" htmlFor="deliveryEstimate">
              <Input {...editTerm("deliveryEstimate")} maxLength={200} placeholder="e.g. 3 weeks from order" />
            </Field>
          </div>
          <Field label="Payment terms" htmlFor="paymentTerms">
            <Input {...editTerm("paymentTerms")} maxLength={500} />
          </Field>
          <Field label="Notes" htmlFor="notes">
            <Textarea {...editTerm("notes")} rows={3} maxLength={4000} />
          </Field>
          <Field label="Exclusions" htmlFor="exclusions">
            <Textarea {...editTerm("exclusions")} rows={2} maxLength={4000} />
          </Field>
        </section>

        <aside className="grid content-start gap-4 lg:sticky lg:top-6 lg:self-start">
          <h2 className="text-base font-semibold">Totals</h2>
          <TotalsTable totals={preview.totals} money={money} hasCharges={charges.length > 0} />
          <MarginSummary costs={preview.costs} money={money} />
          <p className="text-xs text-muted-foreground">
            Calculated by the server: {v.pricingRules.rounding} rounding to {digits} decimals.
            {unpriced > 0 && ` ${unpriced} unpriced line(s) are left out.`}
          </p>
          {showProblems && (
            <Notice tone="warning" title="Fix these to see totals and save:">
              <ul className="mt-1 list-disc pl-5">
                {problems.slice(0, 5).map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Notice>
          )}
          {previewError && !showProblems && <Notice tone="warning">{previewError}</Notice>}
          {reasons.length > 0 && (
            <Notice tone="info" title={dirty ? "With these changes, the quote will need approval:" : "This quote needs approval before it's issued:"}>
              <ul className="mt-1 list-disc pl-5">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </Notice>
          )}
          {result && (
            <Notice tone="error" title={result.problems && result.problems.length > 1 ? result.error : undefined}>
              {result.problems && result.problems.length > 1 ? (
                <ul className="mt-1 list-disc pl-5">
                  {result.problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              ) : (
                result.error
              )}
            </Notice>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={pending || !dirty || problems.length > 0} onClick={save}>
              {pending ? "Working…" : "Save draft"}
            </Button>
            {needsApproval ? (
              <Button size="lg" variant="outline" disabled={pending || dirty} onClick={submit}>
                Ask for approval
              </Button>
            ) : (
              <Button size="lg" variant="outline" disabled={pending || dirty} onClick={issue}>
                Issue quote
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {dirty
              ? `Save your changes before ${needsApproval ? "asking for approval" : "issuing"}.`
              : needsApproval
                ? "The quote is locked while an approver decides."
                : "Issuing freezes this version so it can be sent. Later changes go into a new version."}
          </p>
          {v.approval.history.length > 0 && (
            <div className="grid gap-2">
              <h3 className="text-sm font-semibold">Approval history</h3>
              <ApprovalHistory steps={v.approval.history} currency={v.currency} digits={digits} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
