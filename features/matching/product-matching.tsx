import { Notice } from "@/components/ui/notice";
import { attempt } from "@/lib/api/client";
import { getRfqMatches } from "@/lib/api/queries";
import type { RfqDetail } from "@/lib/api/types";
import { MatchList } from "./match-list";

export async function ProductMatching({ rfq }: { rfq: RfqDetail }) {
  const { data, error } = await attempt(getRfqMatches(rfq.id));
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return <MatchList rfqId={rfq.id} items={rfq.items} matches={data} readOnly={rfq.outcome !== null} />;
}
