import { request } from "./api-core";

import type { AdminProjectListResult, BatchSummary, Project } from "../types/api";

/** 项目分类管理接口。 */
export const adminProjectsApi = {
  list: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") qs.set(key, String(value));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request<AdminProjectListResult>(`/admin/projects${suffix}`);
  },

  create: (payload: { name: string; ownerId: string }) =>
    request<Project>("/admin/projects", {
      method: "POST",
      body: payload,
    }),

  update: (id: string, name: string) =>
    request<Project>(`/admin/projects/${id}`, {
      method: "PATCH",
      body: { name },
    }),

  batchDelete: (ids: string[]) =>
    request<BatchSummary<unknown>>("/admin/projects/batch", {
      method: "POST",
      body: { ids, action: "delete" },
    }),

  remove: (id: string, moveAssetsTo?: string) =>
    request<{
      id: string;
      hard: boolean;
      deprecatedHard: true;
      deletedAt: string;
      movedAssets: number;
      retained: { assets: number; tasks: number };
    }>(
      `/admin/projects/${id}${moveAssetsTo ? `?moveAssetsTo=${encodeURIComponent(moveAssetsTo)}` : ""}`,
      { method: "DELETE" },
    ),
};
