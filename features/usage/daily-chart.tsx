"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Day = { day: string; succeeded: number; failed: number };

const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Extractions per UTC day. One series, so no legend; failures are in the tooltip and the table. */
export function DailyChart({ days }: { days: Day[] }) {
  const data = days.map((d) => ({ ...d, total: d.succeeded + d.failed, label: label(d.day) }));
  return (
    <figure className="grid gap-3">
      <div className="h-56 w-full" role="img" aria-label={`Extractions per day over ${data.length} days. See the table below.`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis dataKey="label" tickLine={false} interval="preserveStartEnd" minTickGap={24} axisLine={{ stroke: "var(--border)" }} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6 }}
              content={({ active, payload }) => {
                const d = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined;
                if (!d) return null;
                return (
                  <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-sm">
                    <p className="font-medium text-foreground">{d.label}</p>
                    <p className="text-muted-foreground">
                      {d.total} extraction{d.total === 1 ? "" : "s"} · {d.failed} failed
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="total" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <table className="mt-2 w-full max-w-sm text-sm">
          <thead className="text-left text-muted-foreground">
            <tr><th className="py-1 font-medium">Day (UTC)</th><th className="py-1 text-right font-medium">Extractions</th><th className="py-1 text-right font-medium">Failed</th></tr>
          </thead>
          <tbody>
            {data.filter((d) => d.total).map((d) => (
              <tr key={d.day} className="border-t"><td className="py-1">{d.label}</td><td className="py-1 text-right tabular-nums">{d.total}</td><td className="py-1 text-right tabular-nums">{d.failed}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
