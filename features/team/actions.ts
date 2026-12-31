"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, attempt } from "@/lib/api/client";
import type { Membership, Role, Team } from "@/lib/api/types";

export type TeamResult = { error: string } | { ok: true } | undefined;

const done = (error: { message: string } | null): TeamResult => {
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
};

export async function inviteMember(_prev: TeamResult, form: FormData): Promise<TeamResult> {
  const body = { email: String(form.get("email") ?? ""), role: String(form.get("role") ?? "") as Role };
  const { error } = await attempt(api<Team>("/v1/team/invitations", { method: "POST", body }));
  return done(error);
}

export async function revokeInvitation(id: string): Promise<TeamResult> {
  const { error } = await attempt(api<Team>(`/v1/team/invitations/${encodeURIComponent(id)}/revoke`, { method: "POST", body: {} }));
  return done(error);
}

export async function updateMember(userId: string, change: { role?: Role; deactivated?: boolean }): Promise<TeamResult> {
  const { error } = await attempt(api<Team>(`/v1/team/members/${encodeURIComponent(userId)}`, { method: "PUT", body: change }));
  return done(error);
}

export async function acceptInvitation(id: string): Promise<{ error: string } | undefined> {
  const { error } = await attempt(
    api<Membership>(`/v1/invitations/${encodeURIComponent(id)}/accept`, { method: "POST", body: {} }),
  );
  // ALREADY_MEMBER: a second tab or double click got there first.
  if (error && error.code !== "ALREADY_MEMBER") return { error: error.message };
  redirect("/dashboard");
}
