import Form from "next/form";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import type { RfqListQuery, TeamMember } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { listUrl, OUTCOMES, OWNER_ROLES, PRIORITIES } from "./pipeline-info";

const VIEWS = [["open", "Open"], ["closed", "Closed"], ["all", "All"]] as const;

/** Whether anything besides the open/closed view and the order narrows the list. */
export const isFiltered = ({ q, status, outcome, owner, priority, overdue, receivedFrom, receivedTo }: RfqListQuery) =>
  Boolean(q || status || outcome || owner || priority || overdue || receivedFrom || receivedTo);

/** A plain GET form: every filter lives in the URL, so a filtered list can be bookmarked or shared. */
export function RfqFilters({ query, members }: { query: RfqListQuery; members: TeamMember[] }) {
  const { state, sort } = query;
  const owners = members.filter((m) => !m.isYou && (OWNER_ROLES.includes(m.role) || m.userId === query.owner));
  return (
    <div className="grid gap-4">
      <nav aria-label="RFQ views" className="flex gap-1">
        {VIEWS.map(([value, label]) => (
          <Link
            key={value}
            // Filters that make no sense in the other view are dropped when the page reads the URL.
            href={listUrl({ ...query, state: value, cursor: undefined })}
            aria-current={state === value ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm",
              state === value ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {/* The key resets the fields when the filters change through a link. */}
      <Form key={listUrl({ ...query, cursor: undefined })} action="/rfqs" role="search" className="grid gap-4 rounded-lg border p-4">
        {state !== "open" && <input type="hidden" name="state" value={state} />}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="col-span-2">
            <Field label="Search" htmlFor="rfq-q">
              <Input id="rfq-q" type="search" name="q" defaultValue={query.q} maxLength={200} placeholder="Reference, customer or item" />
            </Field>
          </div>
          <Field label="Owner" htmlFor="rfq-owner">
            <Select id="rfq-owner" name="owner" defaultValue={query.owner ?? ""}>
              <option value="">Anyone</option>
              <option value="me">Me</option>
              <option value="none">Unassigned</option>
              {owners.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.email ?? "Unknown email"}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority" htmlFor="rfq-priority">
            <Select id="rfq-priority" name="priority" defaultValue={query.priority ?? ""}>
              <option value="">Any</option>
              {Object.entries(PRIORITIES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="rfq-status">
            <Select id="rfq-status" name="status" defaultValue={query.status ?? ""}>
              <option value="">Any</option>
              <option value="extracted">Ready to review</option>
              <option value="reviewed">Reviewed</option>
              <option value="extraction_failed">Extraction failed</option>
              <option value="extracting">Extracting</option>
            </Select>
          </Field>
          {state === "closed" ? (
            <Field label="Outcome" htmlFor="rfq-outcome">
              <Select id="rfq-outcome" name="outcome" defaultValue={query.outcome ?? ""}>
                <option value="">Any</option>
                {Object.entries(OUTCOMES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Due" htmlFor="rfq-overdue">
              <Select id="rfq-overdue" name="overdue" defaultValue={query.overdue ?? ""}>
                <option value="">Any time</option>
                <option value="true">Overdue</option>
              </Select>
            </Field>
          )}
          <Field label="Received from" htmlFor="rfq-from">
            <Input id="rfq-from" type="date" name="receivedFrom" defaultValue={query.receivedFrom} />
          </Field>
          <Field label="Received to" htmlFor="rfq-to">
            <Input id="rfq-to" type="date" name="receivedTo" defaultValue={query.receivedTo} />
          </Field>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Order" htmlFor="rfq-sort">
            <Select id="rfq-sort" name="sort" defaultValue={sort ?? ""}>
              <option value="">Newest first</option>
              <option value="due">Due date first</option>
            </Select>
          </Field>
          <Button type="submit" variant="outline" size="lg">
            Apply
          </Button>
          {isFiltered(query) && (
            <Link href={listUrl({ state, sort })} className={buttonVariants({ variant: "ghost", size: "lg" })}>
              Clear filters
            </Link>
          )}
        </div>
      </Form>
    </div>
  );
}
