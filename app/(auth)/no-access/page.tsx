import type { Metadata } from "next";
import { SignOutButton } from "@/features/auth/sign-out-button";

export const metadata: Metadata = { title: "Access turned off" };

export default function NoAccessPage() {
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">Your access is turned off</h1>
      <p className="mt-2 mb-5 text-sm text-muted-foreground">
        An admin of your workspace turned off your access. Ask them to turn it back on, then sign in again.
      </p>
      <div className="-ml-2.5">
        <SignOutButton />
      </div>
    </>
  );
}
