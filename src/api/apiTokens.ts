import type { ApiTokenListItem, CreatedApiToken } from "../types/ApiToken";

import {
  apiTokenListSchema,
  createdApiTokenSchema,
  createApiTokenRequestSchema,
  revokeApiTokenResponseSchema,
} from "../types/ApiToken";
import { api } from "./client";

export function listApiTokens(workspaceId: number): Promise<ApiTokenListItem[]> {
  return api.get(`/auth/workspaces/${workspaceId}/api-tokens`, apiTokenListSchema);
}

export function createApiToken(workspaceId: number, name: string): Promise<CreatedApiToken> {
  return api.post(
    `/auth/workspaces/${workspaceId}/api-tokens`,
    { name },
    createApiTokenRequestSchema,
    createdApiTokenSchema
  );
}

export function revokeApiToken(workspaceId: number, id: number): Promise<{ success: boolean }> {
  return api.delete(
    `/auth/workspaces/${workspaceId}/api-tokens/${id}`,
    revokeApiTokenResponseSchema
  );
}
