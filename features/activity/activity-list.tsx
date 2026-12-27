import Link from "next/link";
import { formatDateTime } from "@/features/rfqs/format";
import type { ActivityEvent } from "@/lib/api/types";
import { actionLabel, entityUrl, facts, fieldLabel, valueLabel } from "./describe";

/** `showEntity`: also name what each event is about, for lists that mix many things. */
export function ActivityEvents({ events, you, showEntity }: { events: ActivityEvent[]; you?: string; showEntity?: boolean }) {
  return (
    <ol aria-label="Activity" className="divide-y rounded-lg border">
      {events.map((e) => (
        <li key={e.id} className="px-4 py-3 text-sm">
          <p className="wrap-anywhere">
            <span className="font-medium">{actionLabel(e.action)}</span>
            {(showEntity || e.entity.type === "follow_up") && <EntityName event={e} link={!!showEntity} />}
            {facts(e).map((fact) => (
              <span key={fact} className="text-muted-foreground">
                {" "}· {fact}
              </span>
            ))}
          </p>
          <p className="text-xs wrap-anywhere text-muted-foreground">
            {e.actor ? (e.actor.id === you ? "You" : (e.actor.email ?? "Someone")) : "QuoteFlow"} · {formatDateTime(e.at)}
          </p>
          {e.changes.length > 0 && (
            <ul className="mt-1.5 grid gap-0.5 text-xs">
              {e.changes.map((c) => (
                <li key={c.field} className="wrap-anywhere">
                  <span className="text-muted-foreground">{fieldLabel(c.field)}:</span>{" "}
                  {c.to === undefined ? (
                    "changed"
                  ) : (
                    <>
                      {valueLabel(c.field, c.from ?? null)} <span aria-hidden>→</span>
                      <span className="sr-only">changed to</span> {valueLabel(c.field, c.to)}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

function EntityName({ event, link }: { event: ActivityEvent; link: boolean }) {
  const { label } = event.entity;
  const url = link ? entityUrl(event) : null;
  // The workspace's own name adds nothing: everything here is about it.
  if (event.entity.type === "organization" || (!label && !url)) return null;
  const name = label ?? "Open";
  return (
    <>
      :{" "}
      {url ? (
        <Link href={url} className="underline underline-offset-2">
          {name}
        </Link>
      ) : (
        name
      )}
    </>
  );
}
