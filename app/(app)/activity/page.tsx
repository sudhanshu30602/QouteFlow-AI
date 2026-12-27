import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { ActivityEvents } from "@/features/activity/activity-list";
import { ENTITIES } from "@/features/activity/describe";
import { ActivityPages, readBefore } from "@/features/activity/pages";
import { attempt } from "@/lib/api/client";
import { getActivity, getTeam } from "@/lib/api/queries";
import type { ActivityEntity } from "@/lib/api/types";

export const metadata: Metadata = { title: "Activity" };

export default function ActivityPage({ searchParams }: PageProps<"/activity">) {
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Activity</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Who changed what, newest first. Contact details and notes show only that they changed.
      </p>
      <Suspense fallback={<Loading label="Loading activity" />}>
        <Activity searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function Activity({ searchParams }: Pick<PageProps<"/activity">, "searchParams">) {
  const params = await searchParams;
  // Anything unknown in the URL is ignored instead of failing the page.
  const entity = (Object.keys(ENTITIES) as ActivityEntity[]).find((e) => e === params.entity);
  const actor = typeof params.actor === "string" && UUID.test(params.actor) ? params.actor : undefined;
  const before = readBefore(params.before);
  // The backend refuses anyone whose role can't see this.
  const [{ data, error }, { data: team }] = await Promise.all([attempt(getActivity({ entity, actor, before })), attempt(getTeam())]);
  if (error) return <Notice tone="error">{error.message}</Notice>;

  const url = (b?: number) => {
    const query = new URLSearchParams({ ...(entity && { entity }), ...(actor && { actor }), ...(b && { before: String(b) }) });
    return query.size ? `/activity?${query}` : "/activity";
  };
  return (
    <div className="grid gap-4">
      <Form key={`${entity}|${actor}`} action="/activity" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <Field label="About" htmlFor="activity-entity">
          <Select id="activity-entity" name="entity" defaultValue={entity ?? ""}>
            <option value="">Everything</option>
            {Object.entries(ENTITIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Done by" htmlFor="activity-actor">
          <Select id="activity-actor" name="actor" defaultValue={actor ?? ""}>
            <option value="">Everyone</option>
            {team?.members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.isYou ? "You" : (m.email ?? "Unknown email")}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" variant="outline" size="lg">
          Show
        </Button>
      </Form>
      {data.items.length ? (
        <ActivityEvents events={data.items} you={team?.members.find((m) => m.isYou)?.userId} showEntity />
      ) : (
        <div className="rounded-lg border border-dashed px-6 py-16 text-center">
          <p className="font-medium">{entity || actor ? "No activity matches these filters" : "No activity yet"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Changes are recorded from the day this feature was added.</p>
        </div>
      )}
      <ActivityPages url={url} before={before} next={data.nextBefore} />
    </div>
  );
}
