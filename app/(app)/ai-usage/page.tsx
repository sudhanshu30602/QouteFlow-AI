import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { DailyChart } from "@/features/usage/daily-chart";
import { attempt } from "@/lib/api/client";
import { getAiUsage } from "@/lib/api/queries";
import type { AiUsage } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "AI usage" };

const RANGES = [7, 30, 90] as const;
const FIELD_LABELS: Record<string, string> = {
  company: "Company", contact: "Contact", email: "Email", phone: "Phone", reference: "Reference",
  deliveryDate: "Delivery date", deliveryLocation: "Delivery location", currency: "Currency", paymentTerms: "Payment terms",
};

const n = (x: number) => x.toLocaleString("en");
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
const secs = (ms: number | null) => (ms === null ? "–" : `${(ms / 1000).toFixed(1)} s`);

export default function AiUsagePage({ searchParams }: PageProps<"/ai-usage">) {
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">AI usage</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        How much the AI is used, how fast and reliable it is, and how often people correct it.
      </p>
      <Suspense fallback={<Loading label="Loading AI usage" />}>
        <Usage searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Usage({ searchParams }: Pick<PageProps<"/ai-usage">, "searchParams">) {
  const raw = Number((await searchParams).days);
  const days = (RANGES as readonly number[]).includes(raw) ? raw : 30;
  const { data: u, error } = await attempt(getAiUsage(days));
  if (error) return <Notice tone="error">{error.message}</Notice>;

  return (
    <div className="grid gap-10">
      <nav aria-label="Period" className="flex gap-1.5">
        {RANGES.map((r) => (
          <Link key={r} href={`/ai-usage?days=${r}`} aria-current={r === days ? "page" : undefined}
            className={cn(buttonVariants({ variant: r === days ? "secondary" : "ghost", size: "sm" }))}>
            Last {r} days
          </Link>
        ))}
      </nav>

      <KpiRow u={u} />

      <section className="grid gap-3">
        <h2 className="text-base font-semibold">Extractions per day</h2>
        {u.daily.length ? <DailyChart days={everyDay(u)} /> : <p className="text-sm text-muted-foreground">No extractions in this period.</p>}
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <Corrections u={u} />
        <Suggestions u={u} />
      </div>

      <Steps u={u} />
    </div>
  );
}

/** Every UTC day of the period, with zeros where nothing ran, so the bars read as a timeline. */
function everyDay(u: AiUsage) {
  const byDay = new Map(u.daily.map((d) => [d.day, d]));
  const out: AiUsage["daily"] = [];
  const end = new Date().toISOString().slice(0, 10);
  for (let d = new Date(u.since.slice(0, 10) + "T00:00:00Z"); ; d = new Date(d.getTime() + 86_400_000)) {
    const day = d.toISOString().slice(0, 10);
    out.push(byDay.get(day) ?? { day, succeeded: 0, failed: 0 });
    if (day >= end) break;
  }
  return out;
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border px-4 py-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function KpiRow({ u }: { u: AiUsage }) {
  const c = u.corrections;
  const s = u.suggestions;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Tile label="RFQs extracted" value={n(u.extraction.runs)} note={`${n(u.extraction.failed)} failed · ${n(u.transcription.runs)} from documents`} />
      <Tile label="Typical extraction time" value={secs(u.extraction.latencyP50Ms)} note={`Slowest 5%: ${secs(u.extraction.latencyP95Ms)} or more`} />
      <Tile label="Confirmed without changes" value={pct(c.rfqsUntouched, c.rfqsReviewed)} note={`${n(c.rfqsUntouched)} of ${n(c.rfqsReviewed)} confirmed RFQs`} />
      <Tile label="Suggestions accepted as is" value={pct(s.acceptedAsSuggested, s.acceptedAsSuggested + s.changed)} note={`${n(s.changed)} changed by a person`} />
      <Tile label="Tokens used" value={n(u.tokens.input + u.tokens.output)} note={`${n(u.tokens.input)} in · ${n(u.tokens.output)} out`} />
      <Tile
        label="Estimated cost"
        value={u.tokens.estimatedCostUsd === null ? "–" : `$${u.tokens.estimatedCostUsd.toFixed(4)}`}
        note={u.tokens.estimatedCostUsd === null ? "No token prices set (free tier)" : "At configured token prices; embeddings not included"}
      />
      <Tile label="Matching runs" value={n(u.matching.runs)} note={`${n(u.matching.items)} items · ${n(u.matching.degraded)} with AI unavailable`} />
      <Tile label="Documents read" value={n(u.transcription.runs)} note={`${n(u.transcription.failed)} couldn't be read`} />
    </div>
  );
}

function Corrections({ u }: { u: AiUsage }) {
  const c = u.corrections;
  const rows = Object.entries(c.fieldEdits).sort((a, b) => b[1] - a[1]);
  return (
    <section className="grid content-start gap-3">
      <h2 className="text-base font-semibold">What people corrected</h2>
      <p className="text-sm text-muted-foreground">
        In {n(c.rfqsReviewed)} RFQs confirmed in this period, compared with what the AI read.
      </p>
      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground">
          <tr><th className="py-1.5 font-medium">Field</th><th className="py-1.5 text-right font-medium">RFQs changed</th><th className="py-1.5 text-right font-medium">Rate</th></tr>
        </thead>
        <tbody>
          {rows.map(([field, count]) => (
            <tr key={field} className="border-t"><td className="py-1.5">{FIELD_LABELS[field] ?? field}</td><td className="py-1.5 text-right tabular-nums">{n(count)}</td><td className="py-1.5 text-right tabular-nums">{pct(count, c.rfqsReviewed)}</td></tr>
          ))}
          <tr className="border-t"><td className="py-1.5">Items edited</td><td className="py-1.5 text-right tabular-nums">{n(c.items.edited)}</td><td className="py-1.5 text-right tabular-nums">{pct(c.items.edited, c.items.extracted)} of items</td></tr>
          <tr className="border-t"><td className="py-1.5">Items removed</td><td className="py-1.5 text-right tabular-nums">{n(c.items.removed)}</td><td className="py-1.5 text-right tabular-nums">{pct(c.items.removed, c.items.extracted)} of items</td></tr>
          <tr className="border-t"><td className="py-1.5">Items added by hand</td><td className="py-1.5 text-right tabular-nums">{n(c.items.added)}</td><td className="py-1.5 text-right" /></tr>
        </tbody>
      </table>
    </section>
  );
}

function Suggestions({ u }: { u: AiUsage }) {
  const s = u.suggestions;
  const rows: [string, number, string][] = [
    ["Accepted the suggested product", s.acceptedAsSuggested, "One product was suggested and chosen"],
    ["Chose a different product, or none", s.changed, "The suggestion was wrong or not wanted"],
    ["Chose one of several that fit", s.choseFromSeveral, "The AI left the choice open"],
    ["Agreed nothing fits", s.agreedNothingFits, ""],
    ["Found a product the AI missed", s.overrodeNothingFits, "The AI said nothing fits"],
    ["Waiting for a decision", s.pending, ""],
  ];
  return (
    <section className="grid content-start gap-3">
      <h2 className="text-base font-semibold">Product suggestions</h2>
      <p className="text-sm text-muted-foreground">{n(s.decided)} items decided in this period.</p>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([label, count, hint]) => (
            <tr key={label} className="border-t first:border-t-0">
              <td className="py-1.5">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</td>
              <td className="py-1.5 text-right align-top tabular-nums">{n(count)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Steps({ u }: { u: AiUsage }) {
  const rows: [string, { runs: number; latencyP50Ms: number | null; latencyP95Ms: number | null; inputTokens: number; outputTokens: number }, string][] = [
    ["Read documents", u.transcription, `${n(u.transcription.failed)} failed · ${n(u.transcription.retries)} retries`],
    ["Extract fields", u.extraction, `${n(u.extraction.failed)} failed · ${n(u.extraction.retries)} retries`],
    ["Word customer questions", u.clarification, `${n(u.clarification.failed)} failed · ${n(u.clarification.retries)} retries`],
    ["Compare products", u.matching, `${n(u.matching.degraded)} with AI unavailable`],
  ];
  return (
    <section className="grid gap-3">
      <h2 className="text-base font-semibold">Each AI step</h2>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Step</th><th className="px-4 py-2 text-right font-medium">Runs</th>
              <th className="px-4 py-2 font-medium">Problems</th><th className="px-4 py-2 text-right font-medium">Typical time</th>
              <th className="px-4 py-2 text-right font-medium">Slowest 5%</th><th className="px-4 py-2 text-right font-medium">Tokens in / out</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, s, problems]) => (
              <tr key={name} className="border-t">
                <td className="px-4 py-2">{name}</td><td className="px-4 py-2 text-right tabular-nums">{n(s.runs)}</td>
                <td className="px-4 py-2 text-muted-foreground">{problems}</td>
                <td className="px-4 py-2 text-right tabular-nums">{secs(s.latencyP50Ms)}</td><td className="px-4 py-2 text-right tabular-nums">{secs(s.latencyP95Ms)}</td>
                <td className="px-4 py-2 text-right tabular-nums">{n(s.inputTokens)} / {n(s.outputTokens)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Model and prompt versions are stored with every run. Embedding calls for product search aren&apos;t counted yet.</p>
    </section>
  );
}
