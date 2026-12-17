import "server-only";
import { cache } from "react";
import { api } from "./client";
import type { Me, Product, ProductList, RfqDetail, RfqList, RfqMatches } from "./types";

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
