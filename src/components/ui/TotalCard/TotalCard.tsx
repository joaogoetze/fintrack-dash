import "./TotalCard.css";

interface TotalCardProps {
  label: string;
  value: number;
  paidValue?: number;
  paidLabel?: string;
  unpaidValue?: number;
  unpaidLabel?: string;
  isCurrency?: boolean;
  loading?: boolean;
}

export default function TotalCard({
  label,
  value,
  paidValue,
  paidLabel = "Pago",
  unpaidValue,
  unpaidLabel = "A Pagar",
  isCurrency = true,
  loading = false,
}: TotalCardProps) {
  const formatarValor = (valor: number): string =>
    isCurrency
      ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor)
      : String(valor);

  const hasBreakdown = paidValue !== undefined && unpaidValue !== undefined;
  const progressPercent =
    hasBreakdown && value > 0
      ? Math.min(100, Math.max(0, Math.round(((paidValue || 0) / value) * 100)))
      : 0;

  if (!hasBreakdown) {
    return (
      <div className={`total-card${loading ? " is-loading" : ""}`}>
        <span className="total-card-label">{label}</span>
        {loading
          ? <span className="total-card-skeleton" />
          : <span className="total-card-value">{formatarValor(value)}</span>}
      </div>
    );
  }

  return (
    <div className={`total-card total-card-detailed${loading ? " is-loading" : ""}`}>
      <div className="total-card-section total-card-primary">
        <span className="total-card-label">{label}</span>
        {loading
          ? <span className="total-card-skeleton" />
          : <span className="total-card-value">{formatarValor(value)}</span>}
      </div>

      <div className="total-card-divider" />

      <div className="total-card-section">
        <div className="total-card-subitem">
          <span className="total-dot total-dot-paid" />
          <span className="total-card-label">{paidLabel}</span>
        </div>
        {loading
          ? <span className="total-card-skeleton" />
          : <span className="total-card-subvalue text-paid">{formatarValor(paidValue || 0)}</span>}
      </div>

      <div className="total-card-divider" />

      <div className="total-card-section">
        <div className="total-card-subitem">
          <span className="total-dot total-dot-unpaid" />
          <span className="total-card-label">{unpaidLabel}</span>
        </div>
        {loading
          ? <span className="total-card-skeleton" />
          : <span className="total-card-subvalue text-unpaid">{formatarValor(unpaidValue || 0)}</span>}
      </div>

      {!loading && value > 0 && (
        <div className="total-card-progress" title={`${progressPercent}% concluído`}>
          <div
            className="total-card-progress-bar"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}
    </div>
  );
}
