import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { LogoForm } from "@/features/settings/logo-form";
import { SettingsForm } from "@/features/settings/settings-form";
import { attempt } from "@/lib/api/client";
import { getMe, getSettings } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Settings</h1>
      <Suspense fallback={<Loading label="Loading settings" />}>
        <WorkspaceSettings />
      </Suspense>
    </>
  );
}

async function WorkspaceSettings() {
  const [settings, me] = await Promise.all([attempt(getSettings()), attempt(getMe())]);
  if (settings.error) return <Notice tone="error">{settings.error.message}</Notice>;
  const canEdit = me.data?.membership?.permissions.includes("manageSettings") ?? false;
  return (
    <div className="grid gap-10">
      <SettingsForm settings={settings.data} canEdit={canEdit} />
      <LogoForm logoId={settings.data.logoId} canEdit={canEdit} />
    </div>
  );
}
