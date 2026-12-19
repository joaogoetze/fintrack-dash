import { z } from "zod";

import { 
  incomeSchema, 
  createIncomeSchema, 
  updateIncomeSchema,
  updateIncomePaidStatusSchema,
  type Income,
  type CreateIncomeInput,
  type UpdateIncomeInput,
  type UpdateIncomePaidStatusInput
} from "../types";
import { api, appendQuery } from "./client";

const incomesResponseSchema = z.object({
  incomes: z.array(incomeSchema),
  total: z.number(),
  totalPaid: z.number().default(0),
  totalUnpaid: z.number().default(0),
});

type IncomesResponse = z.infer<typeof incomesResponseSchema>;

export function getIncomes(activeMonth: string, memberId?: number | ""): Promise<IncomesResponse> {
    return api.get(appendQuery(`/incomes/${activeMonth}`, { memberId }), incomesResponseSchema);
}

export function createIncome(data: CreateIncomeInput): Promise<Income> {
    return api.post("/incomes", data, createIncomeSchema, incomeSchema);
}

export function updateIncomePaid(id: number, paid: boolean, walletId?: number | null, amount?: number, date?: string | null): Promise<Income> {
    const data: UpdateIncomePaidStatusInput = { paid, walletId, amount, date };
    return api.put(`/incomes/${id}/paid`, data, updateIncomePaidStatusSchema, incomeSchema);
}

export function updateIncome(id: number, data: UpdateIncomeInput): Promise<Income> {
    return api.put(`/incomes/${id}`, data, updateIncomeSchema, incomeSchema);
}

export function deleteIncome(id: number): Promise<void> {
    return api.delete(`/incomes/${id}`);
}

export function restoreIncome(id: number): Promise<void> {
    return api.post(`/incomes/${id}/restore`, {});
}