import "server-only";
import { cache } from "react";
import { api } from "./client";
import type { Me, RfqDetail, RfqList } from "./types";

/** Deduplicated within one request. */
export const getMe = cache(() => api<Me>("/v1/me"));

export const getRfq = (id: string) => api<RfqDetail>(`/v1/rfqs/${encodeURIComponent(id)}`);

export const getRfqs = (cursor?: string) =>
  api<RfqList>(`/v1/rfqs?${new URLSearchParams({ limit: "25", ...(cursor && { cursor }) })}`);
