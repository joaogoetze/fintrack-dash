import { z } from "zod";

export const categoryEstimateSchema = z.object({
  categoryId: z.number(),
  name: z.string(),
  estimatedAmount: z.coerce.number(),
  cap: z.coerce.number(),
  spent: z.coerce.number(),
  remaining: z.coerce.number(),
});

export const summarySchema = z.object({
  totalExpenses: z.coerce.number(),
  paidExpenses: z.coerce.number().default(0),
  unpaidExpenses: z.coerce.number().default(0),
  totalIncome: z.coerce.number(),
  paidIncome: z.coerce.number().default(0),
  unpaidIncome: z.coerce.number().default(0),
  materializedRecurringIncome: z.coerce.number().default(0),
  materializedRecurringExpenses: z.coerce.number().default(0),
  projectedIncome: z.coerce.number().default(0),
  categoryEstimateRemaining: z.coerce.number().default(0),
  categoryEstimates: z.array(categoryEstimateSchema).default([]),
  confirmedBalance: z.coerce.number(),
  projectedBalance: z.coerce.number().default(0),
});

export type Summary = z.infer<typeof summarySchema>;
export type CategoryEstimate = z.infer<typeof categoryEstimateSchema>;

export const dueExpenseSchema = z.object({
  id: z.number(),
  name: z.string(),
  amount: z.coerce.number(),
  date: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  walletId: z.number().nullable().optional(),
  walletName: z.string().optional().nullable(),
  walletDeleted: z.boolean().optional(),
  paymentMethodId: z.number().nullable().optional(),
  paymentMethodName: z.string().optional().nullable(),
  paymentMethodKind: z.enum(["immediate", "invoice", "investment"]).nullable().optional(),
  paymentMethodWalletName: z.string().optional().nullable(),
  destinationWalletId: z.number().nullable().optional(),
  destinationWalletName: z.string().nullable().optional(),
  destinationWalletDeleted: z.boolean().optional(),
  memberId: z.number().nullable().optional(),
  categoryId: z.number().nullable().optional(),
  categoryName: z.string().optional().nullable(),
  categoryDeleted: z.boolean().optional(),
  installmentGroupId: z.number().nullable().optional(),
  installmentIndex: z.number().nullable().optional(),
  installmentCount: z.number().nullable().optional(),
  recurringTransactionId: z.number().nullable().optional(),
  paid: z.boolean().optional(),
});

export type DueExpense = z.infer<typeof dueExpenseSchema> & {
  date: string;
  dueDate: string;
  walletId: number | null;
  walletName?: string;
  walletDeleted?: boolean;
  memberId: number | null;
  recurringTransactionId: number | null;
  paid: boolean;
  categoryName?: string | null;
  categoryDeleted?: boolean;
  installmentGroupId?: number | null;
  installmentIndex?: number | null;
  installmentCount?: number | null;
};

export const dueTransactionSchema = dueExpenseSchema.extend({
  type: z.enum(["income", "expense"]),
});

export type DueTransaction = z.infer<typeof dueTransactionSchema> & {
  date: string;
  dueDate: string;
  walletId: number | null;
  walletName?: string;
  walletDeleted?: boolean;
  memberId: number | null;
  recurringTransactionId: number | null;
  paid: boolean;
  type: "income" | "expense";
  categoryName?: string | null;
  categoryDeleted?: boolean;
  installmentGroupId?: number | null;
  installmentIndex?: number | null;
  installmentCount?: number | null;
};

export const dueTransactionsResponseSchema = z.array(dueTransactionSchema);

export type DueTransactionsResponse = z.infer<typeof dueTransactionsResponseSchema>;