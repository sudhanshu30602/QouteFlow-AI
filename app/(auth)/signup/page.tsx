import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="mb-5 text-xl font-semibold tracking-tight">Create an account</h1>
      <SignUpForm />
    </>
  );
}
