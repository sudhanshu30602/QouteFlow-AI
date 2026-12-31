import Link from "next/link";
import { formatDate, formatDateTime } from "@/features/rfqs/format";
import { OverdueBadge } from "@/features/rfqs/pipeline-badges";
import type { FollowUp } from "@/lib/api/types";
import { FollowUpControls } from "./follow-up-forms";
import { personLabel, type Person } from "./people";

/** `people`: who it can be given to; leave out to show no controls. */
export function FollowUpRow({ followUp: f, you, people, showRfq }: {
  followUp: FollowUp;
  you: string;
  people?: Person[];
  showRfq?: boolean;
}) {
  return (
    <li className="grid gap-3 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium wrap-anywhere">{f.title}</p>
          {showRfq && (
            <p className="text-sm wrap-anywhere">
              <Link href={`/rfqs/${f.rfq.id}`} className="underline underline-offset-2">
                {f.rfq.customer ?? "Unknown customer"}
              </Link>
              {f.rfq.reference && <span className="text-muted-foreground"> · {f.rfq.reference}</span>}
            </p>
          )}
          <p className="text-xs wrap-anywhere text-muted-foreground">
            {f.status === "done" && f.finishedAt
              ? `Done ${formatDateTime(f.finishedAt)} · ${f.finishedBy ?? "Someone"}`
              : `Due ${formatDate(f.dueDate)} · ${personLabel(f.assignee, you)}`}
          </p>
          {f.result && <p className="mt-1 text-sm wrap-anywhere whitespace-pre-line">{f.result}</p>}
        </div>
        {f.overdue && <OverdueBadge />}
      </div>
      {people && f.status === "open" && <FollowUpControls followUp={f} people={people} />}
    </li>
  );
}
