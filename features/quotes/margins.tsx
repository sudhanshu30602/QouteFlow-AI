import type { QuoteCosts } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const percent = (n: number | null) => (n === null ? "–" : `${n.toLocaleString("en", { maximumFractionDigits: 2 })}%`);

/** Under a line's amount. Only people who may see costs get any. */
export function LineMargin({ costs, index }: { costs: QuoteCosts | null; index: number }) {
  if (!costs) return null;
  const m = costs.lines[index];
  if (!m) return <span className="block text-xs text-muted-foreground">Margin not known</span>;
  return (
    <span className={cn("block text-xs", m.belowMinimum || m.margin < 0 ? "font-medium text-destructive" : "text-muted-foreground")}>
      Margin {percent(m.marginPercent)}
      {m.belowMinimum && " · too low"}
    </span>
  );
}

export function MarginSummary({ costs, money }: { costs: QuoteCosts | null; money: (n: number) => string }) {
  if (!costs) return null;
  const { totals: t, minMarginPercent: minimum } = costs;
  const known = costs.lines.some(Boolean);
  return (
    <section aria-label="Margin" className="grid gap-2 rounded-lg border border-dashed px-4 py-3 text-sm">
      <h3 className="font-semibold">Margin</h3>
      {known ? (
        <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5">
          <dt className="text-muted-foreground">Sales, before tax</dt>
          <dd className="text-right tabular-nums">{money(t.net)}</dd>
          <dt className="text-muted-foreground">Cost</dt>
          <dd className="text-right tabular-nums">{money(t.cost)}</dd>
          <dt className="font-medium">Margin</dt>
          <dd className={cn("text-right font-medium tabular-nums", t.margin < 0 && "text-destructive")}>
            {money(t.margin)} ({percent(t.marginPercent)})
          </dd>
        </dl>
      ) : (
        <p className="text-muted-foreground">No line has both a price and a known cost yet.</p>
      )}
      <p className="text-xs text-muted-foreground">
        {known && t.linesWithoutMargin > 0 && `${t.linesWithoutMargin} line(s) without a known price or cost are left out. `}
        {minimum !== null && `Lines below ${percent(minimum)} need approval. `}
        Extra charges aren&apos;t included. Customers never see this.
      </p>
    </section>
  );
}
