import type { QuoteCosts, QuoteDetail } from "@/lib/api/types";
import { formatDate, formatNumber } from "@/features/rfqs/format";
import { formatMoney } from "./format";
import { LineMargin, MarginSummary } from "./margins";
import { TotalsTable } from "./totals-table";

/** Read-only view of a version that can't be edited (issued, or an older version). */
export function QuoteView({ quote, costs }: { quote: QuoteDetail; costs: QuoteCosts | null }) {
  const v = quote.current;
  const digits = v.pricingRules.minorDigits;
  const money = (n: number | null) => formatMoney(n, v.currency, digits);
  const price = (n: number) => n.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 4) });
  const terms: [string, string | null][] = [
    ["Valid until", v.validUntil && formatDate(v.validUntil)],
    ["Delivery", v.deliveryEstimate],
    ["Payment terms", v.paymentTerms],
    ["Notes", v.notes],
    ["Exclusions", v.exclusions],
  ];
  return (
    <div className="grid gap-8">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="w-8 px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">Item</th>
              <th className="px-3 py-2 text-right font-medium">Qty</th>
              <th className="px-3 py-2 text-right font-medium">Unit price</th>
              <th className="px-3 py-2 text-right font-medium">Disc.</th>
              <th className="px-3 py-2 text-right font-medium">Tax</th>
              <th className="px-3 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {v.lines.map((l, i) => (
              <tr key={l.id} className="border-t align-top">
                <td className="px-3 py-2.5 text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2.5">
                  {l.description}
                  {l.sku && <span className="block text-xs text-muted-foreground">SKU {l.sku}</span>}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {formatNumber(l.quantity)} {l.unit}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{l.unitPrice === null ? "–" : price(l.unitPrice)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{l.discountPercent ? `${l.discountPercent}%` : "–"}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{l.taxRate}%</td>
                <td className="px-3 py-2.5 text-right tabular-nums">
                  {money(l.net)}
                  <LineMargin costs={costs} index={i} />
                </td>
              </tr>
            ))}
            {v.charges.map((c, i) => (
              <tr key={i} className="border-t bg-muted/20">
                <td className="px-3 py-2.5 text-muted-foreground">+</td>
                <td className="px-3 py-2.5" colSpan={4}>
                  {c.label}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{c.taxRate}%</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{money(c.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <dl className="grid content-start gap-4 text-sm sm:grid-cols-2">
          {terms.map(([label, value]) => (
            <div key={label}>
              <dt className="font-medium">{label}</dt>
              <dd className="whitespace-pre-wrap text-muted-foreground">{value ?? "Not stated"}</dd>
            </div>
          ))}
        </dl>
        <div className="grid content-start gap-4">
          <TotalsTable totals={v.totals} money={money} hasCharges={v.charges.length > 0} />
          <MarginSummary costs={costs} money={money} />
        </div>
      </div>
    </div>
  );
}
