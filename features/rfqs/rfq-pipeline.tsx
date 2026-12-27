import { Notice } from "@/components/ui/notice";
import { attempt } from "@/lib/api/client";
import { getMe, getTeam } from "@/lib/api/queries";
import type { Me, RfqDetail, Team } from "@/lib/api/types";
import { formatDate, formatDateTime } from "./format";
import { CloseRfq, PlanForm, ReopenRfq, type OwnerOption } from "./pipeline-forms";
import { OUTCOMES, OWNER_ROLES, PRIORITIES } from "./pipeline-info";

/** Who works on the RFQ, by when, and how it ended. Shows controls only to roles that may use them. */
export async function RfqPipeline({ rfq }: { rfq: RfqDetail }) {
  const [{ data: me, error }, { data: team }] = await Promise.all([attempt(getMe()), attempt(getTeam())]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const permissions = me.membership?.permissions ?? [];
  const canEdit = permissions.includes("editRfqs");

  if (rfq.outcome) {
    const { result, reason, closedAt, closedBy } = rfq.outcome;
    return (
      <section aria-label="Outcome" className="grid gap-3 rounded-lg border p-4">
        <div className="text-sm">
          <p>
            <span className="font-medium">{OUTCOMES[result]}</span>
            <span className="text-muted-foreground">
              {" "}· {closedBy ?? "Someone"} · {formatDateTime(closedAt)}
            </span>
          </p>
          {reason && <p className="mt-1 wrap-break-word whitespace-pre-line">“{reason}”</p>}
        </div>
        <Plan rfq={rfq} me={me} />
        {canEdit && <ReopenRfq id={rfq.id} />}
      </section>
    );
  }

  return (
    <section aria-label="Planning" className="grid gap-4 rounded-lg border p-4">
      {canEdit ? (
        <>
          <PlanForm
            // Start again from the saved values after every save.
            key={JSON.stringify([rfq.owner?.id, rfq.priority, rfq.dueDate])}
            id={rfq.id}
            saved={{ ownerId: rfq.owner?.id ?? null, priority: rfq.priority, dueDate: rfq.dueDate }}
            owners={ownerOptions(rfq, me, team, permissions.includes("assignRfqs"))}
            overdue={rfq.overdue}
          />
          {rfq.status !== "extracting" && <CloseRfq id={rfq.id} />}
        </>
      ) : (
        <Plan rfq={rfq} me={me} />
      )}
    </section>
  );
}

function Plan({ rfq, me }: { rfq: RfqDetail; me: Me }) {
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
      <div>
        <dt className="text-xs text-muted-foreground">Owner</dt>
        <dd>{ownerLabel(rfq, me)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Priority</dt>
        <dd>{PRIORITIES[rfq.priority]}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Quote due</dt>
        <dd>
          {rfq.dueDate ? formatDate(rfq.dueDate) : "Not set"}
          {rfq.overdue && <span className="font-medium text-destructive"> · Overdue</span>}
        </dd>
      </div>
    </dl>
  );
}

function ownerLabel({ owner }: RfqDetail, me: Me) {
  if (!owner) return "Unassigned";
  if (owner.id === me.id) return "You";
  return `${owner.email ?? "Unknown email"}${owner.active ? "" : " (access off)"}`;
}

/** The choices the backend would accept: managers pick anyone, others take a free RFQ or release their own. */
function ownerOptions(rfq: RfqDetail, me: Me, team: Team | null, canAssign: boolean): OwnerOption[] {
  const current = rfq.owner && { value: rfq.owner.id, label: ownerLabel(rfq, me) };
  const nobody = { value: "", label: "Unassigned" };
  const you = { value: me.id, label: "You" };
  if (!canAssign) return current && current.value !== me.id ? [current] : [nobody, you];
  const others = (team?.members ?? [])
    .filter((m) => !m.isYou && !m.deactivated && OWNER_ROLES.includes(m.role))
    .map((m) => ({ value: m.userId, label: m.email ?? "Unknown email" }));
  const options = [nobody, you, ...others];
  // Someone whose access or role changed keeps the RFQ until it is given to someone else.
  return current && !options.some((o) => o.value === current.value) ? [...options, current] : options;
}
