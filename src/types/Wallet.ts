import { z } from "zod";

const walletMethodSchema = z.object({
  id: z.number(),
  kind: z.enum(["immediate", "invoice"]),
  closingDay: z.number().int().min(1).max(31).nullable().optional(),
  dueDay: z.number().int().min(1).max(31).nullable().optional(),
});

const walletSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  balance: z.coerce.number(),
  deletedAt: z.coerce.date().nullable().optional(),
  memberId: z.number().nullable().optional(),
  methods: z.array(walletMethodSchema).optional(),
});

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
  .omit({ id: true, deletedAt: true, methods: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    methods: z.array(walletCreateMethodSchema).optional(),
  });

export type CreateWalletInput = z.infer<typeof createWalletSchema>;

export const updateWalletSchema = walletSchema
  .omit({ id: true, deletedAt: true, methods: true })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    methods: z.array(walletCreateMethodSchema).optional(),
  });

export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;

export type Wallet = z.infer<typeof walletSchema>;

export type WalletsResponse = {
  wallets: Wallet[];
  total: number;
};

export { walletSchema };