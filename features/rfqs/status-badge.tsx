import type { RfqStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const statuses: Record<RfqStatus, { label: string; className: string }> = {
  extracting: { label: "Extracting", className: "bg-muted text-muted-foreground" },
  extracted: { label: "Ready to review", className: "bg-sky-100 text-sky-900" },
  extraction_failed: { label: "Extraction failed", className: "bg-destructive/10 text-destructive" },
  reviewed: { label: "Reviewed", className: "bg-emerald-100 text-emerald-900" },
};

export function StatusBadge({ status }: { status: RfqStatus }) {
  const { label, className } = statuses[status];
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)}>
      {label}
    </span>
  );
}
