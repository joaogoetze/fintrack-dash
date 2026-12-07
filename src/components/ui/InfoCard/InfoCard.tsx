import { Link } from "react-router-dom";

import "./InfoCard.css";

interface InfoCardFigure {
  label: string;
  value: number;
}

interface InfoCardLine {
  label: string;
  value: number;
}

interface InfoCardProps {
  label?: string;
  value?: number;
  paidValue?: number;
  paidLabel?: string;
  unpaidValue?: number;
  unpaidLabel?: string;
  estimateValue?: number;
  estimateLabel?: string;
  progressLabel?: string;
  figures?: InfoCardFigure[];
  lines?: InfoCardLine[];
  note?: string;
  secondaryLabel?: string;
  secondaryValue?: number;
  type?: "income" | "expense" | "balance";
  to?: string;
}

function amountTone(amount: number): string {
  if (amount < 0) return "negative";
  if (amount > 0) return "positive";
  return "";
}

export default function InfoCard({
  label,
  value,
  paidValue,
  paidLabel,
  unpaidValue,
  unpaidLabel,
  estimateValue,
  estimateLabel,
  progressLabel,
  figures,
  lines,
  note,
  secondaryLabel,
  secondaryValue,
  type = "balance",
  to,
}: InfoCardProps) {
  const formatCurrency = (val: number): string =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val);

  const hasFigures = figures !== undefined && figures.length > 0;
  const hasBreakdown = paidValue !== undefined && unpaidValue !== undefined;
  const progressPercent =
    hasBreakdown && value !== undefined && value > 0
      ? Math.min(100, Math.max(0, Math.round(((paidValue || 0) / value) * 100)))
      : 0;

  const body = (
    <div className={`info-card info-card-${type}`}>
      {(label || (hasBreakdown && value !== undefined && value > 0)) && (
      <div className="info-card-header">
        {label && <span className="info-card-label">{label}</span>}
        {hasBreakdown && value !== undefined && value > 0 && (
          <span className="info-card-percentage">
            {progressPercent}%{progressLabel ? ` ${progressLabel}` : ""}
          </span>
        )}
      </div>
      )}

      {hasFigures ? (
        <div className="info-card-figures">
          {figures.map((figure) => (
            <div key={figure.label} className="info-card-figure">
              <span className="info-card-label">{figure.label}</span>
              <span className={`info-card-figure-value ${amountTone(figure.value)}`}>
                {formatCurrency(figure.value)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="info-card-value">{formatCurrency(value ?? 0)}</div>
      )}

      {hasBreakdown && (
        <div className="info-card-breakdown">
          <div className="info-card-progress-bar">
            <div
              className={`info-card-progress-fill fill-${type}`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="info-card-details">
            <div className="info-card-subitem">
              <span className="subitem-indicator indicator-paid" />
              <span className="subitem-label">{paidLabel || "Efetivado"}:</span>
              <span className="subitem-value">{formatCurrency(paidValue || 0)}</span>
            </div>
            <div className="info-card-subitem">
              <span className="subitem-indicator indicator-unpaid" />
              <span className="subitem-label">{unpaidLabel || "Pendente"}:</span>
              <span className="subitem-value">{formatCurrency(unpaidValue || 0)}</span>
            </div>
            {estimateValue !== undefined && (
              <div className="info-card-subitem">
                <span className="subitem-indicator indicator-estimate" />
                <span className="subitem-label">{estimateLabel || "Estimativas restantes"}:</span>
                <span className="subitem-value">{formatCurrency(estimateValue)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {lines && lines.length > 0 && (
        <div className="info-card-lines">
          {lines.map((line) => (
            <div key={line.label} className="info-card-line">
              <span className="subitem-label">{line.label}</span>
              <span className="subitem-value">{formatCurrency(line.value)}</span>
            </div>
          ))}
        </div>
      )}

      {note && <p className="info-card-note">{note}</p>}

      {secondaryValue !== undefined && secondaryLabel && (
        <div className="info-card-secondary-footer">
          <span className="secondary-label">{secondaryLabel}:</span>
          <span
            className={`secondary-value ${
              secondaryValue < 0 ? "negative" : secondaryValue > 0 ? "positive" : ""
            }`}
          >
            {formatCurrency(secondaryValue)}
          </span>
        </div>
      )}
    </div>
  );

  if (!to) return body;
  return (
    <Link to={to} className="info-card-link">
      {body}
    </Link>
  );
}