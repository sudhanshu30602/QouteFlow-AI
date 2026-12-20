import "server-only";
import { cache } from "react";
import { api } from "./client";
import type { AiUsage, ApprovalQueueItem, Me, Permission, Team, Product, ProductList, QuoteDetail, QuoteSummary, RfqDetail, RfqList, RfqMatches, Settings } from "./types";

/** Deduplicated within one request. */
export const getMe = cache(() => api<Me>("/v1/me"));

export const getRfq = (id: string) => api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(id)}`);

export const getRfqs = (cursor?: string) =>
  api<RfqList>(`/v1/rfqs?${new URLSearchParams({ limit: "25", ...(cursor && { cursor }) })}`);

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

export const getSettings = () => api<Settings>("/v1/settings");

export const getQuotes = (rfqId?: string) =>
  api<{ items: QuoteSummary[] }>(`/v1/quotes${rfqId ? `?${new URLSearchParams({ rfqId })}` : ""}`);

export const getQuote = (id: string, version?: number) =>
  api<QuoteDetail>(`/v1/quotes/${encodeURIComponent(id)}${version ? `?version=${version}` : ""}`);

export const getAiUsage = (days: number) => api<AiUsage>(`/v1/ai-usage?days=${days}`);

export const getTeam = () => api<Team>("/v1/team");

export const getApprovals = () => api<{ items: ApprovalQueueItem[] }>("/v1/approvals");

/** Whether the signed-in member's role allows this. For hiding controls only: the backend enforces it. */
export async function can(permission: Permission) {
  const me = await getMe().catch(() => null);
  return me?.membership?.permissions.includes(permission) ?? false;
}
