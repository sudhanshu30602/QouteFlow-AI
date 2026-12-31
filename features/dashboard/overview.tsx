import Link from "next/link";
import type { ReactNode } from "react";
import { currencyDigits, formatMoney } from "@/features/quotes/format";
import { QuoteStatusBadge } from "@/features/quotes/status-badge";
import { formatDate } from "@/features/rfqs/format";
import { listUrl } from "@/features/rfqs/pipeline-info";
import type { CurrencyAmount, Dashboard, Permission } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** What the numbers mean is decided by the backend (src/dashboard/schemas.ts); links open the matching list. */
export function Overview({ data, permissions }: { data: Dashboard; permissions: Permission[] }) {
  const { rfqs, followUps, mine, quotes, results } = data;
  const closed = results.won + results.lost + results.other;
  const waiting = quotes.find((q) => q.status === "pending_approval")?.count ?? 0;
  return (
    <>
      {permissions.includes("editRfqs") && (
        <Section title="Your work">
          <Tiles>
            <Tile label="Your open RFQs" value={mine.open} href={listUrl({ owner: "me" })} />
            <Tile label="Overdue" value={mine.overdue} href={listUrl({ owner: "me", overdue: "true" })} urgent />
            <Tile label="Due soon" value={mine.dueSoon} note="Today or in the next 3 days" href={listUrl({ owner: "me", sort: "due" })} />
            <Tile
              label="Follow-ups to do"
              value={mine.followUps.overdue + mine.followUps.today}
              note={`${mine.followUps.overdue} overdue · ${mine.followUps.today} today`}
              href="/follow-ups?who=me"
              urgent={mine.followUps.overdue > 0}
            />
          </Tiles>
        </Section>
      )}

      <Section title="Whole workspace">
        <Tiles>
          <Tile label="Open RFQs" value={rfqs.open} href={listUrl({})} />
          <Tile label="New" value={rfqs.new} note="Open, received in the last 7 days" href={listUrl({ receivedFrom: rfqs.newSince })} />
          <Tile label="Unassigned" value={rfqs.unassigned} href={listUrl({ owner: "none" })} />
          <Tile label="Overdue" value={rfqs.overdue} href={listUrl({ overdue: "true" })} urgent />
          <Tile label="Due soon" value={rfqs.dueSoon} note="Today or in the next 3 days" href={listUrl({ sort: "due" })} />
          <Tile
            label="Follow-ups to do"
            value={followUps.overdue + followUps.today}
            note={`${followUps.overdue} overdue · ${followUps.today} today`}
            href="/follow-ups"
            urgent={followUps.overdue > 0}
          />
          {permissions.includes("approveQuotes") && <Tile label="Waiting for approval" value={waiting} href="/approvals" />}
        </Tiles>
      </Section>

      <div className="grid gap-10 md:grid-cols-2">
        <Section title="Open RFQs by status">
          <dl className="divide-y rounded-lg border text-sm">
            {(
              [
                ["Being read by AI", "extracting"],
                ["Couldn't be read", "extraction_failed"],
                ["Needs review", "extracted"],
                ["Confirmed", "reviewed"],
              ] as const
            ).map(([label, status]) => (
              <div key={status} className="flex justify-between gap-4 px-4 py-2.5">
                <dt>
                  <Link href={listUrl({ status })} className="underline-offset-2 hover:underline">
                    {label}
                  </Link>
                </dt>
                <dd className="tabular-nums">{rfqs.byStatus[status]}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Results of the last 30 days" note={`RFQs closed since ${formatDate(results.since)}.`}>
          {closed ? (
            <dl className="divide-y rounded-lg border text-sm">
              <Result label="Won" count={results.won} amounts={results.wonAmounts} />
              <Result label="Lost" count={results.lost} />
              <Result label="Cancelled or closed" count={results.other} />
            </dl>
          ) : (
            <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Nothing closed in this period.</p>
          )}
        </Section>
      </div>

      <Section title="Quotes in progress" note="Latest version of each quote on an open RFQ, tax included. Lines without a price aren't in the totals.">
        {quotes.some((q) => q.count) ? (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 text-right font-medium">Quotes</th>
                  <th className="px-4 py-2 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((q) => (
                  <tr key={q.status} className="border-t align-top">
                    <td className="px-4 py-2.5">
                      <QuoteStatusBadge status={q.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{q.count}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{q.count ? <Amounts amounts={q.amounts} /> : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            No quotes on open RFQs. Create one from a confirmed RFQ.
          </p>
        )}
      </Section>
    </>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid content-start gap-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

const Tiles = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</ul>;

/** `urgent` stands out only when there is something to do. */
function Tile({ label, value, note, href, urgent }: { label: string; value: number; note?: string; href: string; urgent?: boolean }) {
  return (
    <li>
      <Link
        href={href}
        className="block h-full rounded-lg border px-4 py-3 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className={cn("mt-1 block text-2xl font-semibold tabular-nums", urgent && value > 0 && "text-destructive")}>{value}</span>
        {note && <span className="mt-0.5 block text-xs text-muted-foreground">{note}</span>}
      </Link>
    </li>
  );
}

function Result({ label, count, amounts = [] }: { label: string; count: number; amounts?: CurrencyAmount[] }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt>{label}</dt>
      <dd className="text-right tabular-nums">
        {count}
        {amounts.length > 0 && (
          <span className="block text-xs text-muted-foreground">
            <Amounts amounts={amounts} />
          </span>
        )}
      </dd>
    </div>
  );
}

/** One line per currency: amounts in different currencies are never added up. */
function Amounts({ amounts }: { amounts: CurrencyAmount[] }) {
  return amounts.map((a) => (
    <span key={a.currency} className="block">
      {formatMoney(a.value, a.currency, currencyDigits(a.currency))}
    </span>
  ));
}
