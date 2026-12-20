import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { TeamManager } from "@/features/team/team-manager";
import { attempt } from "@/lib/api/client";
import { getMe, getTeam } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Team</h1>
      <p className="mb-6 text-sm text-muted-foreground">Who can use this workspace, and what their role lets them do.</p>
      <Suspense fallback={<Loading label="Loading team" />}>
        <TeamContent />
      </Suspense>
    </>
  );
}

async function TeamContent() {
  const [{ data: team, error }, { data: me }] = await Promise.all([attempt(getTeam()), attempt(getMe())]);
  if (error) return <Notice tone="error">{error.message}</Notice>;
  const m = me?.membership;
  return <TeamManager team={team} myRole={m?.role ?? "viewer"} canManage={m?.permissions.includes("manageTeam") ?? false} />;
}
