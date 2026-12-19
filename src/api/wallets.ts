import { z } from "zod";

import type { WalletDeleteImpact } from "../utils/deleteImpact";

import { 
  walletSchema, 
  createWalletSchema, 
  updateWalletSchema,
  type Wallet,
  type CreateWalletInput,
  type UpdateWalletInput,
  type WalletsResponse
} from "../types";
import { api, appendQuery } from "./client";

const walletsResponseSchema = z.object({
  wallets: z.array(walletSchema),
  total: z.number(),
});

export function getWallets(memberId?: number | ""): Promise<WalletsResponse> {
    return api.get(appendQuery("/wallets", { memberId }), walletsResponseSchema);
}

export function createWallet(data: CreateWalletInput): Promise<Wallet> {
    return api.post("/wallets", data, createWalletSchema, walletSchema);
}

export function updateWallet(id: number, data: UpdateWalletInput): Promise<Wallet> {
    return api.put(`/wallets/${id}`, data, updateWalletSchema, walletSchema);
}

export function deleteWallet(id: number): Promise<void> {
    return api.delete(`/wallets/${id}`);
}

export function restoreWallet(id: number): Promise<void> {
    return api.post(`/wallets/${id}/restore`, {});
}

const walletDeleteImpactSchema = z.object({
  paymentMethods: z.number(),
  incomes: z.number(),
  expenses: z.number(),
  recurring: z.number(),
  transfers: z.number(),
});

export function getWalletDeleteImpact(id: number): Promise<WalletDeleteImpact> {
  return api.get(`/wallets/${id}/impact`, walletDeleteImpactSchema);
}