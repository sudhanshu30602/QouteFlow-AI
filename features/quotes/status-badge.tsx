import type { QuoteStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const STYLES: Record<QuoteStatus, [string, string]> = {
  draft: ["Draft", "border-amber-300 bg-amber-50 text-amber-900"],
  pending_approval: ["Waiting for approval", "border-sky-300 bg-sky-50 text-sky-900"],
  approved: ["Approved", "border-violet-300 bg-violet-50 text-violet-900"],
  issued: ["Issued", "border-emerald-300 bg-emerald-50 text-emerald-900"],
};

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const [label, style] = STYLES[status];
  return <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", style)}>{label}</span>;
}

export const statusLabel = (status: QuoteStatus) => STYLES[status][0];
