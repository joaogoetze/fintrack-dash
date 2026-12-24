import { ArrowDownRight, ArrowUpRight, Scale } from "lucide-react";

import { formatCurrency } from "../../../utils/formatters";

import "./MonthSummary.css";

interface MonthSummaryProps {
  received: number;
  paid: number;
  confirmed: number;
  plannedIncome: number;
  plannedExpenses: number;
  projected: number;
}

function tone(amount: number): string {
  if (amount < 0) return "is-out";
  if (amount > 0) return "is-in";
  return "";
}

function confirmedHint(confirmed: number): string {
  if (confirmed < 0) return `Gastou ${formatCurrency(Math.abs(confirmed))} a mais do que recebeu`;
  if (confirmed > 0) return `Recebeu ${formatCurrency(confirmed)} a mais do que pagou`;
  return "Recebido igual ao pago";
}

export default function MonthSummary({
  received,
  paid,
  confirmed,
  plannedIncome,
  plannedExpenses,
  projected,
}: MonthSummaryProps) {
  return (
    <section className="month-summary">
      <h2 className="dashboard-section-title">Mês</h2>
      <div className="month-summary-cards">
        <div className="month-summary-card">
          <span className="month-summary-icon is-in" aria-hidden="true">
            <ArrowUpRight size={16} />
          </span>
          <div className="month-summary-copy">
            <span className="month-summary-label">Recebido</span>
            <span className="month-summary-value is-in">{formatCurrency(received)}</span>
            <span className="month-summary-hint">Receitas recebidas no mês</span>
            <span className="month-summary-extra">Previstas {formatCurrency(plannedIncome)}</span>
          </div>
        </div>
        <div className="month-summary-card">
          <span className="month-summary-icon is-out" aria-hidden="true">
            <ArrowDownRight size={16} />
          </span>
          <div className="month-summary-copy">
            <span className="month-summary-label">Pago</span>
            <span className="month-summary-value is-out">{formatCurrency(paid)}</span>
            <span className="month-summary-hint">Despesas pagas no mês</span>
            <span className="month-summary-extra">Previstas {formatCurrency(plannedExpenses)}</span>
          </div>
        </div>
        <div className="month-summary-card is-wide">
          <span className={`month-summary-icon ${tone(confirmed) || "is-neutral"}`} aria-hidden="true">
            <Scale size={16} />
          </span>
          <div className="month-summary-copy">
            <span className="month-summary-label">Saldo confirmado</span>
            <span className={`month-summary-value ${tone(confirmed)}`}>{formatCurrency(confirmed)}</span>
            <span className="month-summary-extra">Previsto {formatCurrency(projected)}</span>
            <span className="month-summary-hint">{confirmedHint(confirmed)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
