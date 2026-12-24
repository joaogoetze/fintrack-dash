import { z } from "zod";

const paymentMethodSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  walletId: z.number().nullable(),
  walletName: z.string().optional(),
  walletMemberId: z.number().nullable().optional(),
  kind: z.enum(["immediate", "invoice", "investment"]).default("immediate"),
  closingDay: z.number().int().min(1, "Dia entre 1 e 31").max(31, "Dia entre 1 e 31").nullable().optional(),
  dueDay: z.number().int().min(1, "Dia entre 1 e 31").max(31, "Dia entre 1 e 31").nullable().optional(),
  deletedAt: z.coerce.date().nullable().optional(),
  createdAt: z.coerce.date().optional(),
});

const paymentMethodsResponseSchema = z.object({
  paymentMethods: z.array(paymentMethodSchema),
  total: z.number(),
});

export type PaymentMethodsResponse = z.infer<typeof paymentMethodsResponseSchema>;

export const createPaymentMethodSchema = paymentMethodSchema
  .pick({
    walletId: true,
    kind: true,
    closingDay: true,
    dueDay: true,
  })
  .partial({ kind: true, closingDay: true, dueDay: true })
  .extend({
    kind: z.enum(["immediate", "invoice"]).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "invoice" && (value.closingDay == null || value.dueDay == null)) {
      ctx.addIssue({ code: "custom", message: "Informe o dia de fechamento e o dia de vencimento", path: ["closingDay"] });
    }
    if (value.walletId == null) {
      ctx.addIssue({ code: "custom", message: "Selecione uma carteira", path: ["walletId"] });
    }
  });

export type CreatePaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;

export const updatePaymentMethodSchema = paymentMethodSchema
  .pick({
    closingDay: true,
    dueDay: true,
  })
  .partial({ closingDay: true, dueDay: true });

export type UpdatePaymentMethodInput = z.infer<typeof updatePaymentMethodSchema>;

export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export { paymentMethodSchema, paymentMethodsResponseSchema };
