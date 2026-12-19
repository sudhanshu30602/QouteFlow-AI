import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { attempt } from "@/lib/api/client";
import { getMe } from "@/lib/api/queries";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
          <Link href="/rfqs" className="text-sm font-semibold tracking-tight">
            QuoteFlow
          </Link>
          <nav aria-label="Main" className="flex gap-3 text-sm">
            <Link href="/rfqs" className="hover:underline">
              RFQs
            </Link>
            <Link href="/products" className="hover:underline">
              Products
            </Link>
            <Link href="/quotes" className="hover:underline">
              Quotes
            </Link>
            <Link href="/ai-usage" className="hover:underline">
              AI usage
            </Link>
            <Link href="/settings" className="hover:underline">
              Settings
            </Link>
          </nav>
          <span className="min-w-0 flex-1 truncate text-right text-sm text-muted-foreground">
            <Suspense>
              <WorkspaceName />
            </Suspense>
          </span>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}

async function WorkspaceName() {
  const { data: me } = await attempt(getMe());
  return me?.membership?.organization.name ?? null; // pages report errors themselves
}
