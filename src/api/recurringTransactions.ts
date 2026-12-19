import {
  createRecurringTransactionSchema,
  updateRecurringTransactionSchema,
  recurringTransactionSchema,
  type RecurringTransactionsResponse,
  type RecurringTransaction,
  type CreateRecurringTransactionInput,
  type UpdateRecurringTransactionInput,
} from "../types";
import { api, appendQuery } from "./client";

export function getRecurringTransactions(type?: "income" | "expense", memberId?: number | ""): Promise<RecurringTransactionsResponse> {
  return api.get(appendQuery("/recurring-transactions", { type, memberId }));
}

export function createRecurringTransaction(data: CreateRecurringTransactionInput): Promise<RecurringTransaction> {
  return api.post("/recurring-transactions", data, createRecurringTransactionSchema, recurringTransactionSchema);
}

export function updateRecurringTransaction(id: number, data: UpdateRecurringTransactionInput): Promise<RecurringTransaction> {
  return api.put(`/recurring-transactions/${id}`, data, updateRecurringTransactionSchema, recurringTransactionSchema);
}

export function deleteRecurringTransaction(id: number): Promise<void> {
  return api.delete(`/recurring-transactions/${id}`);
}

export function restoreRecurringTransaction(id: number): Promise<void> {
  return api.post(`/recurring-transactions/${id}/restore`, {});
}
