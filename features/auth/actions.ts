"use server";

import type { AuthError } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { api, attempt } from "@/lib/api/client";
import type { Membership } from "@/lib/api/types";
import { createClient } from "@/utils/supabase/server";

export interface FormState {
  error?: string;
  /** Email address a confirmation link was sent to. */
  sentTo?: string;
  /** Kept so the field survives a failed submit. Never holds the password. */
  email?: string;
}

const Credentials = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Enter your password"),
});
const NewCredentials = Credentials.extend({
  password: z.string().min(8, "Use at least 8 characters for your password"),
});

function messageFor(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link.";
    case "weak_password":
      return "Choose a stronger password.";
    case "email_address_not_authorized":
      return "This project can't send email to that address yet.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      console.error("Auth error:", error.code, error.status, error.message);
      return "Something went wrong. Try again in a moment.";
  }
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "");
  const input = Credentials.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message, email };

  const supabase = createClient(await cookies());
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return { error: messageFor(error), email };
  redirect("/dashboard");
}

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "");
  const input = NewCredentials.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message, email };

  const origin = (await headers()).get("origin");
  const supabase = createClient(await cookies());
  const { data, error } = await supabase.auth.signUp({
    ...input.data,
    // Supabase only follows this if it is an allowed redirect URL of the project.
    options: origin ? { emailRedirectTo: `${origin}/auth/confirm` } : undefined,
  });
  if (error) return { error: messageFor(error), email };
  if (data.session) redirect("/welcome"); // email confirmation is turned off
  return { sentTo: input.data.email };
}

export async function signOut() {
  const supabase = createClient(await cookies());
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function createWorkspace(_prev: FormState, form: FormData): Promise<FormState> {
  const { error } = await attempt(
    api<Membership>("/v1/organizations", { method: "POST", body: { name: String(form.get("name") ?? "") } }),
  );
  // ALREADY_MEMBER: a second tab or double submit got there first.
  if (error && error.code !== "ALREADY_MEMBER") return { error: error.message };
  redirect("/dashboard");
}
