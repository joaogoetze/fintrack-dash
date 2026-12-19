import {
  paymentMethodSchema,
  paymentMethodsResponseSchema,
  createPaymentMethodSchema,
  updatePaymentMethodSchema,
  type PaymentMethod,
  type CreatePaymentMethodInput,
  type UpdatePaymentMethodInput,
  type PaymentMethodsResponse,
} from "../types";
import { api, appendQuery } from "./client";

export function getPaymentMethods(memberId?: number | ""): Promise<PaymentMethodsResponse> {
  return api.get(appendQuery("/payment-methods", { memberId }), paymentMethodsResponseSchema);
}

export function createPaymentMethod(data: CreatePaymentMethodInput): Promise<PaymentMethod> {
  return api.post("/payment-methods", data, createPaymentMethodSchema, paymentMethodSchema);
}

export function updatePaymentMethod(id: number, data: UpdatePaymentMethodInput): Promise<PaymentMethod> {
  return api.put(`/payment-methods/${id}`, data, updatePaymentMethodSchema, paymentMethodSchema);
}

export function deletePaymentMethod(id: number): Promise<void> {
  return api.delete(`/payment-methods/${id}`);
}

export function restorePaymentMethod(id: number): Promise<void> {
  return api.post(`/payment-methods/${id}/restore`, {});
}
