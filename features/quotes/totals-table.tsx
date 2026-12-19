import type { Totals } from "@/lib/api/types";

export function TotalsTable({ totals, money, hasCharges }: {
  totals: Totals;
  money: (n: number) => string;
  hasCharges: boolean;
}) {
  const rows: [string, number][] = [
    ["Subtotal", totals.subtotal],
    ...(totals.discountTotal ? ([["Includes discounts of", totals.discountTotal]] as [string, number][]) : []),
    ...(hasCharges || totals.chargesTotal ? ([["Charges", totals.chargesTotal]] as [string, number][]) : []),
    ["Tax", totals.taxTotal],
  ];
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 rounded-lg border px-4 py-3 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-right tabular-nums">{money(value)}</dd>
        </div>
      ))}
      <div className="contents">
        <dt className="border-t pt-2 font-semibold">Total</dt>
        <dd className="border-t pt-2 text-right text-base font-semibold tabular-nums">{money(totals.grandTotal)}</dd>
      </div>
    </dl>
  );
}
