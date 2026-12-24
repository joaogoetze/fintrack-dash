import { z } from "zod";

const recurringTransactionSchema = z.object({
  id: z.number(),
  type: z.enum(["income", "expense"]),
  name: z.string().min(1, "Nome é obrigatório"),
  amount: z.coerce.number().positive("Valor deve ser positivo"),
  startDate: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  workspaceId: z.number().optional(),
  categoryId: z.number().nullable().optional(),
  categoryName: z.string().nullable().optional(),
  categoryDeleted: z.boolean().optional(),
  paymentMethodId: z.number().nullable().optional(),
  paymentMethodName: z.string().nullable().optional(),
  paymentMethodKind: z.enum(["immediate", "invoice", "investment"]).nullable().optional(),
  paymentMethodWalletName: z.string().nullable().optional(),
  walletId: z.number().nullable().optional(),
  walletName: z.string().nullable().optional(),
  walletDeleted: z.boolean().optional(),
  memberId: z.number().nullable().optional(),
  deletedAt: z.coerce.date().nullable().optional(),
});

export const createRecurringTransactionSchema = recurringTransactionSchema
  .omit({ id: true, deletedAt: true, categoryName: true, categoryDeleted: true, paymentMethodName: true, paymentMethodKind: true, paymentMethodWalletName: true, walletName: true, walletDeleted: true, workspaceId: true })
  .extend({
    startDate: z.string().date("Data de início inválida"),
    dueDate: z.string().date("Data de vencimento inválida").nullable().optional(),
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
  });

export type CreateRecurringTransactionInput = z.infer<typeof createRecurringTransactionSchema>;

export const updateRecurringTransactionSchema = recurringTransactionSchema
  .omit({ id: true, type: true, deletedAt: true, categoryName: true, categoryDeleted: true, paymentMethodName: true, paymentMethodKind: true, paymentMethodWalletName: true, walletName: true, walletDeleted: true, workspaceId: true })
  .extend({
    startDate: z.string().date("Data de início inválida").optional(),
    dueDate: z.string().date("Data de vencimento inválida").nullable().optional(),
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
  });

export type UpdateRecurringTransactionInput = z.infer<typeof updateRecurringTransactionSchema>;

export type RecurringTransaction = z.infer<typeof recurringTransactionSchema>;

export interface RecurringTransactionsResponse {
  recurringTransactions: RecurringTransaction[];
  total: number;
  totalIncomes: number;
  totalExpenses: number;
  netAmount: number;
}

export { recurringTransactionSchema };
