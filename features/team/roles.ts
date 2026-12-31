import type { Role } from "@/lib/api/types";

/** Labels and one-line descriptions, matching the backend's permission table. */
export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  owner: { label: "Owner", description: "Everything, including giving or changing the owner role" },
  admin: { label: "Admin", description: "Team, settings, and all sales work and approvals" },
  sales_manager: { label: "Sales manager", description: "RFQs and who works on them, customers, catalogue, quotes and approvals" },
  sales_rep: { label: "Sales rep", description: "RFQs, customers, product matching and quotes, without costs" },
  procurement: { label: "Procurement", description: "Catalogue and product matching" },
  approver: { label: "Approver", description: "Decides on quotes waiting for approval" },
  viewer: { label: "Viewer", description: "Can see everything except costs, change nothing" },
};

export const ROLE_ORDER: Role[] = ["owner", "admin", "sales_manager", "sales_rep", "procurement", "approver", "viewer"];
