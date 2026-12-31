import { z } from "zod";

const expenseSchema = z.object({
  id: z.number(),
  name: z.string().min(1, "Nome é obrigatório"),
  amount: z.coerce.number().positive("Valor deve ser positivo"),
  date: z.string().date("Data inválida").nullable(),
  walletId: z.number().nullable(),
  walletName: z.string().optional().nullable(),
  walletDeleted: z.boolean().optional(),
  paymentMethodId: z.number().nullable().optional(),
  paymentMethodName: z.string().optional().nullable(),
  paymentMethodKind: z.enum(["immediate", "invoice", "investment"]).nullable().optional(),
  paymentMethodWalletId: z.number().nullable().optional(),
  paymentMethodWalletName: z.string().nullable().optional(),
  destinationWalletId: z.number().nullable().optional(),
  destinationWalletName: z.string().nullable().optional(),
  destinationWalletDeleted: z.boolean().optional(),
  purchasedAt: z.string().date().nullable().optional(),
  installmentGroupId: z.number().nullable().optional(),
  installmentIndex: z.number().nullable().optional(),
  installmentCount: z.number().nullable().optional(),
  categoryId: z.number().nullable().optional(),
  categoryName: z.string().optional().nullable(),
  categoryDeleted: z.boolean().optional(),
  recurringTransactionId: z.number().nullable(),
  memberId: z.number().nullable().optional(),
  dueDate: z.string().date("Data de vencimento inválida").nullable(),
  paid: z.boolean(),
  deletedAt: z.coerce.date().nullable().optional(),
});

export const createExpenseSchema = expenseSchema
  .omit({ id: true, deletedAt: true, walletName: true, walletDeleted: true, categoryName: true, categoryDeleted: true, paymentMethodName: true, paymentMethodKind: true, paymentMethodWalletId: true, paymentMethodWalletName: true, destinationWalletName: true, destinationWalletDeleted: true })
  .partial({
    date: true,
    walletId: true,
    categoryId: true,
    recurringTransactionId: true,
    dueDate: true,
    paid: true,
    memberId: true,
    destinationWalletId: true,
  })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido").optional(),
  });

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = expenseSchema
  .omit({ deletedAt: true, walletName: true, walletDeleted: true, categoryName: true, categoryDeleted: true, paymentMethodName: true, paymentMethodKind: true, paymentMethodWalletId: true, paymentMethodWalletName: true, destinationWalletName: true, destinationWalletDeleted: true })
  .partial({
    name: true,
    amount: true,
    date: true,
    dueDate: true,
    walletId: true,
    categoryId: true,
    recurringTransactionId: true,
    paid: true,
    destinationWalletId: true,
  })
  .extend({
    name: z.string().trim().min(1, "Nome é obrigatório").max(80, "Nome deve ter no máximo 80 caracteres"),
    memberId: z.number("Selecione um membro"),
    month: z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido").optional(),
  });

export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;

export const updateExpensePaidStatusSchema = z.object({
  paid: z.boolean(),
  paymentMethodId: z.number().nullable().optional(),
  amount: z.coerce.number().optional(),
  date: z.string().date().nullable().optional(),
  settleInvoice: z.boolean().optional(),
  sourceWalletId: z.number().optional(),
  destinationWalletId: z.number().optional(),
  categoryId: z.number().nullable().optional(),
});

export type UpdateExpensePaidStatusInput = z.infer<typeof updateExpensePaidStatusSchema>;

export type Expense = z.infer<typeof expenseSchema>;

export { expenseSchema };