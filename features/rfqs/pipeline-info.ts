import type { RfqListQuery, RfqOutcome, RfqPriority, RfqStatus, Role } from "@/lib/api/types";

export const PRIORITIES: Record<RfqPriority, string> = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" };
export const OUTCOMES: Record<RfqOutcome, string> = { won: "Won", lost: "Lost", cancelled: "Cancelled", closed: "Closed" };

/** Roles that can work on RFQs, so can own one. The backend checks this too. */
export const OWNER_ROLES: Role[] = ["owner", "admin", "sales_manager", "sales_rep"];

const STATUSES: RfqStatus[] = ["extracting", "extracted", "extraction_failed", "reviewed"];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Reads the list's filters from the URL. Anything unknown is ignored instead of failing the page. */
export function readListQuery(params: Record<string, string | string[] | undefined>): RfqListQuery {
  const get = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() || undefined : undefined;
  };
  const oneOf = <T extends string>(name: string, allowed: readonly T[]) => allowed.find((a) => a === get(name));
  const day = (name: string) => {
    const value = get(name);
    const date = value && /^\d{4}-\d\d-\d\d$/.test(value) ? new Date(`${value}T00:00:00Z`) : null;
    return date && !isNaN(date.getTime()) && date.toISOString().startsWith(value!) ? value : undefined;
  };
  const state = oneOf("state", ["open", "closed", "all"]) ?? "open";
  const owner = get("owner");
  return {
    state,
    q: get("q")?.slice(0, 200),
    status: oneOf("status", STATUSES),
    outcome: state === "open" ? undefined : oneOf("outcome", Object.keys(OUTCOMES) as RfqOutcome[]),
    owner: owner && (owner === "me" || owner === "none" || UUID.test(owner)) ? owner : undefined,
    priority: oneOf("priority", Object.keys(PRIORITIES) as RfqPriority[]),
    overdue: state === "closed" ? undefined : oneOf("overdue", ["true"]),
    receivedFrom: day("receivedFrom"),
    receivedTo: day("receivedTo"),
    sort: oneOf("sort", ["due"]),
    cursor: get("cursor"),
  };
}

export const listUrl = (query: RfqListQuery) => {
  const { state, ...rest } = query;
  const entries = Object.entries({ ...rest, state: state === "open" ? undefined : state }).filter(([, v]) => v);
  return entries.length ? `/rfqs?${new URLSearchParams(entries as [string, string][])}` : "/rfqs";
};
