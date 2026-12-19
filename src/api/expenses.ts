import { z } from "zod";

import { 
  expenseSchema, 
  createExpenseSchema, 
  updateExpenseSchema,
  updateExpensePaidStatusSchema,
  type Expense,
  type CreateExpenseInput,
  type UpdateExpenseInput,
  type UpdateExpensePaidStatusInput
} from "../types";
import { api, appendQuery } from "./client";

const expensesResponseSchema = z.object({
  expenses: z.array(expenseSchema),
  total: z.number(),
  totalPaid: z.number().default(0),
  totalUnpaid: z.number().default(0),
});

type ExpensesResponse = z.infer<typeof expensesResponseSchema>;

export function getExpenses(activeMonth: string, memberId?: number | ""): Promise<ExpensesResponse> {
    return api.get(appendQuery(`/expenses/${activeMonth}`, { memberId }), expensesResponseSchema);
}

export function createExpense(data: CreateExpenseInput): Promise<Expense> {
    return api.post("/expenses", data, createExpenseSchema, expenseSchema);
}

export function updateExpensePaid(
    id: number,
    paid: boolean,
    paymentMethodId?: number,
    amount?: number,
    date?: string | null,
    settleInvoice?: boolean,
    sourceWalletId?: number,
    destinationWalletId?: number,
    categoryId?: number | null,
): Promise<Expense> {
    const data: UpdateExpensePaidStatusInput = {
        paid,
        paymentMethodId,
        amount,
        date,
        settleInvoice,
        sourceWalletId,
        destinationWalletId,
        categoryId,
    };
    return api.put(`/expenses/${id}/paid`, data, updateExpensePaidStatusSchema, expenseSchema);
}

const invoiceCycleSchema = z.object({
  count: z.number(),
  total: z.coerce.number(),
});

export function getInvoiceCycle(id: number): Promise<{ count: number; total: number }> {
    return api.get(`/expenses/${id}/invoice-cycle`, invoiceCycleSchema);
}

export function updateExpense(id: number, data: UpdateExpenseInput, scope?: "later" | "all"): Promise<Expense> {
    const query = scope ? `?scope=${scope}` : "";
    return api.put(`/expenses/${id}${query}`, data, updateExpenseSchema, expenseSchema);
}

export function deleteExpense(id: number, scope?: "later"): Promise<void> {
    const query = scope === "later" ? "?scope=later" : "";
    return api.delete(`/expenses/${id}${query}`);
}

export function restoreExpense(id: number, scope?: "later"): Promise<void> {
    const query = scope === "later" ? "?scope=later" : "";
    return api.post(`/expenses/${id}/restore${query}`, {});
}