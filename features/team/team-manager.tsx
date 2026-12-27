"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, fieldStyles, Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import type { Role, Team } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { inviteMember, revokeInvitation, updateMember, type TeamResult } from "./actions";
import { ROLE_INFO, ROLE_ORDER } from "./roles";

/** Roles this person may hand out: only an owner may give the owner role. */
const assignable = (myRole: Role) => ROLE_ORDER.filter((r) => r !== "owner" || myRole === "owner");

function RoleSelect({ id, value, roles, onChange, disabled, name }: {
  id: string;
  value: Role;
  roles: Role[];
  onChange?: (role: Role) => void;
  disabled?: boolean;
  name?: string;
}) {
  return (
    <select
      id={id}
      name={name}
      value={onChange ? value : undefined}
      defaultValue={onChange ? undefined : value}
      disabled={disabled}
      onChange={onChange && ((e) => onChange(e.target.value as Role))}
      className={cn(fieldStyles, "h-9 pr-8")}
    >
      {roles.map((r) => (
        <option key={r} value={r}>
          {ROLE_INFO[r].label}
        </option>
      ))}
    </select>
  );
}

export function TeamManager({ team, myRole, canManage }: { team: Team; myRole: Role; canManage: boolean }) {
  const [result, setResult] = useState<TeamResult>();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<TeamResult>) => start(async () => setResult(await fn()));
  const roles = assignable(myRole);

  return (
    <div className="grid gap-10">
      <section className="grid gap-3">
        <h2 className="text-base font-semibold">Members</h2>
        {result && "error" in result && <Notice tone="error">{result.error}</Notice>}
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-muted/40 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Role</th>
                <th className="px-4 py-2 font-medium">Access</th>
              </tr>
            </thead>
            <tbody>
              {team.members.map((m) => {
                // You can't change yourself, and only an owner can touch an owner.
                const locked = !canManage || m.isYou || (m.role === "owner" && myRole !== "owner");
                return (
                  <tr key={m.userId} className="border-t">
                    <td className="px-4 py-2.5">
                      {m.email ?? "Email not known yet"}
                      {m.isYou && <span className="ml-1.5 text-muted-foreground">(you)</span>}
                    </td>
                    <td className="px-4 py-2">
                      {locked ? (
                        ROLE_INFO[m.role].label
                      ) : (
                        <>
                          <label htmlFor={`role-${m.userId}`} className="sr-only">
                            Role of {m.email}
                          </label>
                          <RoleSelect
                            id={`role-${m.userId}`}
                            value={m.role}
                            roles={roles}
                            disabled={pending}
                            onChange={(role) => run(() => updateMember(m.userId, { role }))}
                          />
                        </>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        <span className={m.deactivated ? "text-destructive" : "text-muted-foreground"}>
                          {m.deactivated ? "Turned off" : "Active"}
                        </span>
                        {!locked && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={pending}
                            onClick={() => run(() => updateMember(m.userId, { deactivated: !m.deactivated }))}
                          >
                            {m.deactivated ? "Turn on" : "Turn off"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          People whose access is turned off can&apos;t open the workspace. Their past work stays.
        </p>
      </section>

      {canManage && <InviteForm roles={roles} />}

      {team.invitations.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-base font-semibold">Invited, not joined yet</h2>
          <ul className="divide-y rounded-lg border text-sm">
            {team.invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                <span>
                  {i.email} <span className="text-muted-foreground">· {ROLE_INFO[i.role].label}</span>
                </span>
                {canManage && (i.role !== "owner" || myRole === "owner") && (
                  <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => revokeInvitation(i.id))}>
                    Cancel invitation
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-2">
        <h2 className="text-base font-semibold">What each role can do</h2>
        <dl className="grid gap-1.5 text-sm sm:grid-cols-[10rem_1fr]">
          {ROLE_ORDER.map((r) => (
            <div key={r} className="contents">
              <dt className="font-medium">{ROLE_INFO[r].label}</dt>
              <dd className="text-muted-foreground">{ROLE_INFO[r].description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function InviteForm({ roles }: { roles: Role[] }) {
  const [state, action, pending] = useActionState(inviteMember, undefined);
  return (
    <section className="grid gap-3">
      <h2 className="text-base font-semibold">Invite someone</h2>
      <form action={action} className="grid max-w-xl gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
        <Field label="Email" htmlFor="invite-email">
          <Input id="invite-email" name="email" type="email" autoComplete="off" maxLength={200} required />
        </Field>
        <Field label="Role" htmlFor="invite-role">
          <RoleSelect id="invite-role" name="role" value="sales_rep" roles={roles} />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Inviting…" : "Invite"}
        </Button>
      </form>
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      {state && "ok" in state && (
        <Notice tone="info">Invited. No email is sent: ask them to sign up or sign in with that address, and they&apos;ll see the invitation.</Notice>
      )}
    </section>
  );
}
