import { z } from "zod";

export const apiTokenListItemSchema = z.object({
  id: z.number(),
  workspaceId: z.number(),
  userId: z.number(),
  name: z.string(),
  tokenPrefix: z.string(),
  createdAt: z.coerce.date().optional(),
  lastUsedAt: z.coerce.date().nullable().optional(),
});

export const apiTokenListSchema = z.array(apiTokenListItemSchema);

export const createApiTokenRequestSchema = z.object({
  name: z.string().trim().min(1, "Nome é obrigatório").max(60),
});

export const createdApiTokenSchema = apiTokenListItemSchema.extend({
  token: z.string(),
});

export const revokeApiTokenResponseSchema = z.object({
  success: z.boolean(),
});

export type ApiTokenListItem = z.infer<typeof apiTokenListItemSchema>;
export type CreatedApiToken = z.infer<typeof createdApiTokenSchema>;
export type CreateApiTokenRequest = z.infer<typeof createApiTokenRequestSchema>;
