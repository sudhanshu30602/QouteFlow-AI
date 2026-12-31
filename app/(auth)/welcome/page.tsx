import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceForm } from "@/features/auth/forms";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { Invitations } from "@/features/team/invitations";
import { attempt } from "@/lib/api/client";
import { getMe } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Create your workspace" };

export default function WelcomePage() {
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Create your workspace</h1>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">Your RFQs stay private to this workspace.</p>
      <Suspense fallback={<Skeleton className="h-28" />}>
        <Workspace />
      </Suspense>
      <div className="mt-4 -ml-2.5">
        <SignOutButton />
      </div>
    </>
  );
}

async function Workspace() {
  const { data: me, error } = await attempt(getMe());
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (me.membership) redirect(me.membership.deactivated ? "/no-access" : "/dashboard");
  return (
    <>
      {me.invitations.length > 0 && <Invitations invitations={me.invitations} />}
      <WorkspaceForm />
    </>
  );
}
