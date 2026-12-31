import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { Loading } from "@/components/ui/skeleton";
import { PreferencesForm } from "@/features/notifications/preferences-form";
import { attempt } from "@/lib/api/client";
import { getNotificationPreferences } from "@/lib/api/queries";

export const metadata: Metadata = { title: "Notification settings" };

export default function NotificationSettingsPage() {
  return (
    <div className="max-w-2xl">
      <p className="mb-2 text-sm">
        <Link href="/notifications" className="underline underline-offset-2">
          ← Back to notifications
        </Link>
      </p>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">Choose what you get</h1>
      <p className="mb-6 text-sm text-muted-foreground">Only for you. Notifications show in QuoteFlow; no emails are sent.</p>
      <Suspense fallback={<Loading label="Loading your choices" />}>
        <Preferences />
      </Suspense>
    </div>
  );
}

async function Preferences() {
  const { data, error } = await attempt(getNotificationPreferences());
  if (error) return <Notice tone="error">{error.message}</Notice>;
  return <PreferencesForm muted={data.muted} />;
}
