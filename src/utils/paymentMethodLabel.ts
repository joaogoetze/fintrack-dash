type PaymentMethodKind = "immediate" | "invoice" | "investment";
type InvoiceLabel = "Crédito" | "Fatura";

type PaymentMethodLabelSource = {
  kind?: PaymentMethodKind | null;
  paymentMethodKind?: PaymentMethodKind | null;
  walletName?: string | null;
  paymentMethodWalletName?: string | null;
};

export function paymentMethodKindLabel(
  kind: PaymentMethodKind | null | undefined,
  invoiceLabel: InvoiceLabel = "Crédito",
): string {
  if (kind === "invoice") return invoiceLabel;
  if (kind === "investment") return "Investimento";
  return "Débito/Pix";
}

export function paymentMethodLabel(
  source: PaymentMethodLabelSource,
  invoiceLabel: InvoiceLabel = "Crédito",
): string {
  const kind = source.kind ?? source.paymentMethodKind;
  if (kind === "investment") return "Investimento";
  const type = paymentMethodKindLabel(kind, invoiceLabel);
  const wallet = source.walletName ?? source.paymentMethodWalletName;
  const name = wallet?.trim();
  return name ? `${type} · ${name}` : type;
}

export function invoiceCycleLabel(walletName?: string | null): string {
  const name = walletName?.trim();
  return name ? `Fatura - ${name}` : "Fatura";
}
