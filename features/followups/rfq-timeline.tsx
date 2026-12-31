import Link from "next/link";
import { IfCan } from "@/components/if-can";
import { Notice } from "@/components/ui/notice";
import { formatDateTime } from "@/features/rfqs/format";
import { attempt } from "@/lib/api/client";
import { getMe, getTeam, getTimeline } from "@/lib/api/queries";
import type { TimelineEvent } from "@/lib/api/types";
import { AddFollowUp, NoteForm } from "./follow-up-forms";
import { FollowUpRow } from "./follow-up-row";
import { assignablePeople } from "./people";

/** What is still to do for an open RFQ. */
export async function RfqFollowUps({ rfqId }: { rfqId: string }) {
  const [{ data, error }, { data: me }, { data: team }] = await Promise.all([
    attempt(getTimeline(rfqId)),
    attempt(getMe()),
    attempt(getTeam()),
  ]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const people = me?.membership?.permissions.includes("editRfqs") ? assignablePeople(me, team) : undefined;
  if (!people && !data.followUps.length) return null;
  return (
    <section aria-label="Follow-ups" className="grid gap-3 rounded-lg border p-4">
      <h2 className="text-sm font-medium">Follow-ups</h2>
      {data.followUps.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {data.followUps.map((f) => (
            <FollowUpRow key={f.id} followUp={f} you={me?.id ?? ""} people={people} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing planned.</p>
      )}
      {people && <AddFollowUp rfqId={rfqId} people={people} />}
    </section>
  );
}

/** What happened with the customer. Notes can still be added after the RFQ is closed. */
export async function RfqTimeline({ rfqId }: { rfqId: string }) {
  const { data, error } = await attempt(getTimeline(rfqId));
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return (
    <div className="grid gap-4">
      <IfCan permission="editRfqs">
        <NoteForm rfqId={rfqId} />
      </IfCan>
      {data.events.length > 0 ? (
        <ol aria-label="Timeline" className="divide-y rounded-lg border">
          {data.events.map((e) => (
            <li key={e.id} className="px-4 py-3 text-sm">
              <p className="text-xs wrap-anywhere text-muted-foreground">
                <span className="font-medium text-foreground">{eventLabel(e)}</span> · {e.by ?? "Someone"} · {formatDateTime(e.at)}
              </p>
              <EventBody event={e} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
      )}
    </div>
  );
}

const NOTES = { note: "Note", call: "Call", meeting: "Meeting", message: "Customer message" };
const EMAILS = { sent: "Email sent", demo: "Demo email, not sent", failed: "Email failed", sending: "Email being sent" };

function eventLabel(e: TimelineEvent) {
  if (e.type === "note") return NOTES[e.kind];
  return e.type === "email" ? EMAILS[e.status] : "Follow-up done";
}

function EventBody({ event: e }: { event: TimelineEvent }) {
  if (e.type === "note") return <p className="mt-1 wrap-anywhere whitespace-pre-line">{e.body}</p>;
  if (e.type === "follow_up_done") {
    return (
      <>
        <p className="mt-1 wrap-anywhere">{e.title}</p>
        {e.result && <p className="mt-1 wrap-anywhere whitespace-pre-line text-muted-foreground">{e.result}</p>}
      </>
    );
  }
  return (
    <p className="mt-1 wrap-anywhere">
      <Link href={`/quotes/${e.quoteId}`} className="underline underline-offset-2">
        {e.subject}
      </Link>{" "}
      <span className="text-muted-foreground">
        (version {e.version}) to {e.to.join(", ")}
      </span>
    </p>
  );
}
