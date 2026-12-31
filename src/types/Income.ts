import { z } from "zod";

const incomeSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  amount: z.coerce.number().positive("Valor deve ser positivo"),
  date: z.string().date("Data inválida").nullable(),
  walletId: z.number().nullable(),
  walletName: z.string().optional().nullable(),
  walletDeleted: z.boolean().optional(),
  paymentMethodId: z.number().nullable().optional(),
  paymentMethodName: z.string().optional().nullable(),
  recurringTransactionId: z.number().nullable(),
  memberId: z.number().nullable().optional(),
  dueDate: z.string().date("Data de vencimento inválida").nullable(),
  paid: z.boolean(),
  projected: z.boolean().optional(),
  deletedAt: z.coerce.date().nullable().optional(),
});

export const createIncomeSchema = incomeSchema
  .omit({ id: true, deletedAt: true, walletName: true, walletDeleted: true, paymentMethodName: true })
  .partial({
    date: true,
    walletId: true,
    recurringTransactionId: true,
    dueDate: true,
    paid: true,
    projected: true,
  })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido").optional(),
  });

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;

export const updateIncomeSchema = incomeSchema
  .omit({ deletedAt: true, walletName: true, walletDeleted: true, paymentMethodName: true })
  .partial({
    name: true,
    amount: true,
    date: true,
    dueDate: true,
    walletId: true,
    paymentMethodId: true,
    recurringTransactionId: true,
    paid: true,
    projected: true,
  })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido").optional(),
  });

export type UpdateIncomeInput = z.infer<typeof updateIncomeSchema>;

export const updateIncomePaidStatusSchema = z.object({
  paid: z.boolean(),
  walletId: z.number().nullable().optional(),
  amount: z.coerce.number().optional(),
  date: z.string().date().nullable().optional(),
});

export type UpdateIncomePaidStatusInput = z.infer<typeof updateIncomePaidStatusSchema>;

export type Income = z.infer<typeof incomeSchema>;

export { incomeSchema };