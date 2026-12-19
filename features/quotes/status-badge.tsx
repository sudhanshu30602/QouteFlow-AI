import type { QuoteStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        status === "draft" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-300 bg-emerald-50 text-emerald-900",
      )}
    >
      {status === "draft" ? "Draft" : "Issued"}
    </span>
  );
}
