import { Suspense } from "react";
import { can } from "@/lib/api/queries";
import type { Permission } from "@/lib/api/types";

async function Gate({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  return (await can(permission)) ? children : null;
}

/** Shows its children only if the member's role allows `permission`. Hides controls; the backend enforces. */
export function IfCan({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Gate permission={permission}>{children}</Gate>
    </Suspense>
  );
}
