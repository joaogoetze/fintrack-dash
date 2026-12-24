import {
  paymentMethodsResponseSchema,
  type PaymentMethodsResponse,
} from "../types";
import { api, appendQuery } from "./client";

export function getPaymentMethods(memberId?: number | ""): Promise<PaymentMethodsResponse> {
  return api.get(appendQuery("/payment-methods", { memberId }), paymentMethodsResponseSchema);
}
