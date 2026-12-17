import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { SignInForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="mb-5 text-xl font-semibold tracking-tight">Sign in</h1>
      <Suspense>
        <ConfirmNotice searchParams={searchParams} />
      </Suspense>
      <SignInForm />
    </>
  );
}

async function ConfirmNotice({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  if ((await searchParams).confirm !== "failed") return null;
  return (
    <Notice tone="warning" className="mb-4">
      That confirmation link didn&apos;t sign you in. Your email may already be confirmed, so try signing in. If that
      fails, sign up again for a new link.
    </Notice>
  );
}
