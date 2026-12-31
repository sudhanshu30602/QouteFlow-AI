import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { attempt } from "@/lib/api/client";
import { getMe, getRfqActivity } from "@/lib/api/queries";
import { ActivityEvents } from "./activity-list";

/** The latest few events; the rest is on the history page. */
export async function RfqHistory({ rfqId }: { rfqId: string }) {
  const [{ data, error }, { data: me }] = await Promise.all([attempt(getRfqActivity(rfqId, { limit: 5 })), attempt(getMe())]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (!data.items.length) {
    return <p className="text-sm text-muted-foreground">Nothing recorded yet. Changes made from now on show here.</p>;
  }
  return (
    <div className="grid gap-3">
      <ActivityEvents events={data.items} you={me?.id} />
      {data.nextBefore && (
        <p className="text-sm">
          <Link href={`/rfqs/${rfqId}/history`} className="underline underline-offset-2">
            Full history
          </Link>
        </p>
      )}
    </div>
  );
}
