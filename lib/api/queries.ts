import "server-only";
import { cache } from "react";
import { api } from "./client";
import type { ActivityEntity, ActivityList, AiUsage, ApprovalQueueItem, Clarification, CustomerDetail, CustomerList, Dashboard, FollowUpList, Me, NotificationKind, NotificationList, Permission, Team, Product, ProductList, QuoteCosts, QuoteDetail, QuoteEmails, QuoteSummary, RfqDetail, RfqList, RfqListQuery, RfqMatches, Settings, Timeline, UnreadCount } from "./types";

/** Deduplicated within one request. */
export const getMe = cache(() => api<Me>("/v1/me"));

export const getRfq = (id: string) => api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(id)}`);

export const getRfqs = (query: RfqListQuery) =>
  api<RfqList>(
    `/v1/rfqs?${new URLSearchParams([["limit", "25"], ...Object.entries(query).filter(([, value]) => value)] as [string, string][])}`,
  );

export const getRfqMatches = (id: string) => api<RfqMatches>(`/v1/rfqs/${encodeURIComponent(id)}/matches`);

export const getProduct = (id: string) => api<Product>(`/v1/products/${encodeURIComponent(id)}`);

export const getProducts = ({ q, after, active, limit = 25 }: { q?: string; after?: string; active?: boolean; limit?: number }) =>
  api<ProductList>(
    `/v1/products?${new URLSearchParams({
      limit: String(limit),
      ...(q && { q }),
      ...(after && { after }),
      ...(active !== undefined && { active: String(active) }),
    })}`,
  );

export const getCustomer = (id: string) => api<CustomerDetail>(`/v1/customers/${encodeURIComponent(id)}`);

export const getCustomers = ({ q, after, status = "active", limit = 25 }: {
  q?: string;
  after?: string;
  status?: "active" | "archived" | "all";
  limit?: number;
}) =>
  api<CustomerList>(
    `/v1/customers?${new URLSearchParams({ limit: String(limit), status, ...(q && { q }), ...(after && { after }) })}`,
  );

export const getSettings = () => api<Settings>("/v1/settings");

export const getQuotes = (rfqId?: string) =>
  api<{ items: QuoteSummary[] }>(`/v1/quotes${rfqId ? `?${new URLSearchParams({ rfqId })}` : ""}`);

export const getQuote = (id: string, version?: number) =>
  api<QuoteDetail>(`/v1/quotes/${encodeURIComponent(id)}${version ? `?version=${version}` : ""}`);

export const getQuoteCosts = (id: string, version?: number) =>
  api<QuoteCosts>(`/v1/quotes/${encodeURIComponent(id)}/costs${version ? `?version=${version}` : ""}`);

export const getQuoteEmails = (id: string) => api<QuoteEmails>(`/v1/quotes/${encodeURIComponent(id)}/emails`);

/** Deduplicated within one request: the RFQ page shows it in two places. */
export const getTimeline = cache((rfqId: string) => api<Timeline>(`/v1/rfqs/${encodeURIComponent(rfqId)}/timeline`));

export const getFollowUps = ({ view, assignee, cursor, limit = 25 }: {
  view: "open" | "overdue" | "today" | "upcoming" | "done";
  /** A member's user id or "me". */
  assignee?: string;
  cursor?: string;
  limit?: number;
}) =>
  api<FollowUpList>(
    `/v1/follow-ups?${new URLSearchParams({
      limit: String(limit),
      ...(view === "done" ? { state: "done" } : view !== "open" && { due: view }),
      ...(assignee && { assignee }),
      ...(cursor && { cursor }),
    })}`,
  );

const activityQuery = (query: Record<string, string | number | undefined>) =>
  new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])));

export const getRfqActivity = (rfqId: string, query: { before?: number; limit?: number }) =>
  api<ActivityList>(`/v1/rfqs/${encodeURIComponent(rfqId)}/activity?${activityQuery(query)}`);

/** Owners and admins only. */
export const getActivity = (query: { entity?: ActivityEntity; actor?: string; before?: number; limit?: number }) =>
  api<ActivityList>(`/v1/activity?${activityQuery(query)}`);

/** The signed-in person's own. */
export const getNotifications = ({ unread, before }: { unread?: boolean; before?: number }) =>
  api<NotificationList>(`/v1/notifications?${activityQuery({ unread: unread ? "true" : undefined, before })}`);

export const getUnreadCount = () => api<UnreadCount>("/v1/notifications/unread-count");

export const getNotificationPreferences = () => api<{ muted: NotificationKind[] }>("/v1/notifications/preferences");

/** Newest first. */
export const getClarifications = (rfqId: string) =>
  api<{ items: Clarification[] }>(`/v1/rfqs/${encodeURIComponent(rfqId)}/clarifications`);

export const getDashboard = () => api<Dashboard>("/v1/dashboard");

export const getAiUsage = (days: number) => api<AiUsage>(`/v1/ai-usage?days=${days}`);

export const getTeam = () => api<Team>("/v1/team");

export const getApprovals = () => api<{ items: ApprovalQueueItem[] }>("/v1/approvals");

/** Whether the signed-in member's role allows this. For hiding controls only: the backend enforces it. */
export async function can(permission: Permission) {
  const me = await getMe().catch(() => null);
  return me?.membership?.permissions.includes(permission) ?? false;
}
