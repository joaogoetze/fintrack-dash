import { z } from "zod";

import { 
  summarySchema, 
  dueTransactionsResponseSchema,
  expenseSchema,
  walletSchema,
  type Summary,
  type DueTransaction,
  type Expense,
  type Wallet,
} from "../types";
import { api, appendQuery } from "./client";

const dashboardResponseSchema = z.object({
  summary: summarySchema,
  dueTransactions: dueTransactionsResponseSchema,
  expenses: z.array(expenseSchema),
  wallets: z.array(walletSchema),
});

export type DashboardResponse = {
  summary: Summary;
  dueTransactions: DueTransaction[];
  expenses: Expense[];
  wallets: Wallet[];
};

function mapDue(item: z.infer<typeof dueTransactionsResponseSchema>[number]): DueTransaction {
  return {
    id: item.id,
    name: item.name,
    amount: item.amount,
    date: item.dueDate ?? item.date ?? "",
    dueDate: item.dueDate ?? "",
    walletId: item.walletId ?? null,
    walletName: item.walletName ?? undefined,
    walletDeleted: item.walletDeleted,
    paymentMethodId: item.paymentMethodId ?? null,
    paymentMethodName: item.paymentMethodName ?? undefined,
    paymentMethodKind: item.paymentMethodKind ?? null,
    paymentMethodWalletName: item.paymentMethodWalletName ?? null,
    destinationWalletId: item.destinationWalletId ?? null,
    destinationWalletName: item.destinationWalletName ?? null,
    destinationWalletDeleted: item.destinationWalletDeleted,
    categoryId: item.categoryId ?? null,
    categoryName: item.categoryName ?? null,
    categoryDeleted: item.categoryDeleted,
    installmentGroupId: item.installmentGroupId ?? null,
    installmentIndex: item.installmentIndex ?? null,
    installmentCount: item.installmentCount ?? null,
    memberId: item.memberId ?? null,
    recurringTransactionId: item.recurringTransactionId ?? null,
    paid: item.paid ?? false,
    type: item.type,
  };
}

export function getDashboard(activeMonth: string, memberId?: number | ""): Promise<DashboardResponse> {
  return api.get(appendQuery(`/dashboard/${activeMonth}`, { memberId }), dashboardResponseSchema).then((data) => ({
    summary: data.summary,
    dueTransactions: data.dueTransactions.map(mapDue),
    expenses: data.expenses,
    wallets: data.wallets,
  }));
}

export function getSummary(activeMonth: string, memberId?: number | ""): Promise<Summary> {
    return api.get(appendQuery(`/dashboard/summary/${activeMonth}`, { memberId }), summarySchema);
}

export function getDueTransactions(activeMonth: string, memberId?: number | ""): Promise<DueTransaction[]> {
    return api.get(appendQuery(`/dashboard/dues/${activeMonth}`, { memberId }), dueTransactionsResponseSchema).then(data => data.map(mapDue));
}