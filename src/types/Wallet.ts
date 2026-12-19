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

const walletCreateMethodSchema = z.object({
  kind: z.enum(["immediate", "invoice"]),
  closingDay: z.number().int().min(1).max(31).nullable().optional(),
  dueDay: z.number().int().min(1).max(31).nullable().optional(),
}).superRefine((value, ctx) => {
  if (value.kind === "invoice" && (value.closingDay == null || value.dueDay == null)) {
    ctx.addIssue({ code: "custom", message: "Informe o dia de fechamento e o dia de vencimento", path: ["closingDay"] });
  }
});

export const createWalletSchema = walletSchema
  .omit({ id: true, deletedAt: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    methods: z.array(walletCreateMethodSchema).optional(),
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