type PaymentMethodKind = "immediate" | "invoice" | "investment";

type PaymentMethodLabelSource = {
  kind?: PaymentMethodKind | null;
  paymentMethodKind?: PaymentMethodKind | null;
  walletName?: string | null;
  paymentMethodWalletName?: string | null;
};

export function paymentMethodKindLabel(kind: PaymentMethodKind | null | undefined): string {
  if (kind === "invoice") return "Fatura";
  if (kind === "investment") return "Investimento";
  return "Imediato";
}

export function paymentMethodLabel(source: PaymentMethodLabelSource): string {
  const kind = source.kind ?? source.paymentMethodKind;
  if (kind === "investment") return "Investimento";
  const type = paymentMethodKindLabel(kind);
  const wallet = source.walletName ?? source.paymentMethodWalletName;
  const name = wallet?.trim();
  return name ? `${type} · ${name}` : type;
}

export function invoiceCycleLabel(walletName?: string | null): string {
  const name = walletName?.trim();
  return name ? `Fatura - ${name}` : "Fatura";
}
