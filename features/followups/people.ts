import type { FollowUp, Me, Team } from "@/lib/api/types";
import { OWNER_ROLES } from "@/features/rfqs/pipeline-info";

export interface Person {
  id: string;
  label: string;
}

/** Who the signed-in member may give follow-ups to, themselves first. The backend checks this too. */
export function assignablePeople(me: Me, team: Team | null): Person[] {
  const you = { id: me.id, label: "You" };
  if (!me.membership?.permissions.includes("assignRfqs")) return [you];
  const others = (team?.members ?? []).filter((m) => !m.isYou && !m.deactivated && OWNER_ROLES.includes(m.role));
  return [you, ...others.map((m) => ({ id: m.userId, label: m.email ?? "Unknown email" }))];
}

export const personLabel = ({ id, email, active }: FollowUp["assignee"], you: string) =>
  id === you ? "You" : `${email ?? "Unknown email"}${active ? "" : " (access off)"}`;
