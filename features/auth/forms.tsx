"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { createWorkspace, signIn, signUp } from "./actions";

const linkStyles = "font-medium text-foreground underline underline-offset-4";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="grid gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-sm text-muted-foreground">
        New to QuoteFlow?{" "}
        <Link href="/signup" className={linkStyles}>
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {});
  if (state.sentTo) {
    return (
      <Notice tone="info" title="Check your email">
        Open the confirmation link sent to {state.sentTo} in this browser to finish signing up. If you already have an
        account, <Link href="/login" className={linkStyles}>sign in</Link> instead.
      </Notice>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Work email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 8 characters.">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-describedby="password-hint"
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className={linkStyles}>
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function WorkspaceForm() {
  const [state, action, pending] = useActionState(createWorkspace, {});
  return (
    <form action={action} className="grid gap-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Company name" htmlFor="name">
        <Input id="name" name="name" autoComplete="organization" maxLength={120} required />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating workspace…" : "Create workspace"}
      </Button>
    </form>
  );
}
