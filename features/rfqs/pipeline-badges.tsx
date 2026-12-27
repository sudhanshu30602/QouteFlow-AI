import type { RfqOutcome, RfqPriority } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { OUTCOMES, PRIORITIES } from "./pipeline-info";

const Badge = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)}>{children}</span>
);

export const OutcomeBadge = ({ outcome }: { outcome: RfqOutcome }) => (
  <Badge className={outcome === "won" ? "bg-emerald-100 text-emerald-900" : "bg-muted text-muted-foreground"}>{OUTCOMES[outcome]}</Badge>
);

/** Only what stands out: normal and low priority get no badge. */
export const PriorityBadge = ({ priority }: { priority: RfqPriority }) =>
  priority === "urgent" || priority === "high" ? (
    <Badge className={priority === "urgent" ? "bg-destructive/10 text-destructive" : "bg-amber-100 text-amber-950"}>
      {PRIORITIES[priority]}
    </Badge>
  ) : null;

export const OverdueBadge = () => <Badge className="bg-destructive/10 text-destructive">Overdue</Badge>;
