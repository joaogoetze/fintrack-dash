import { z } from "zod";

const walletSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  balance: z.coerce.number(),
  deletedAt: z.coerce.date().nullable().optional(),
  memberId: z.number().nullable().optional(),
});

const walletsResponseSchema = z.object({
    wallets: z.array(walletSchema),
    total: z.number()
});

export type WalletsResponse = z.infer<typeof walletsResponseSchema>

export const createWalletSchema = walletSchema
  .omit({ id: true, deletedAt: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
  });

export type CreateWalletInput = z.infer<typeof createWalletSchema>;

export const updateWalletSchema = walletSchema
  .omit({ id: true, deletedAt: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
  });

export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;

export type Wallet = z.infer<typeof walletSchema>;

export { walletSchema };