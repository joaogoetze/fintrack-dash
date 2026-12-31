import { formatCurrency, formatMonth } from "../../../utils/formatters";
import { currentMonth } from "../../../utils/monthUtils";
import MonthMeter from "../MonthMeter/MonthMeter";

import "./MonthSummary.css";

interface MonthSummaryProps {
  month: string;
  received: number;
  paid: number;
  confirmed: number;
  plannedIncome: number;
  plannedExpenses: number;
  projected: number;
}

function monthHeading(month: string): string {
  const formatted = formatMonth(month);
  const name = formatted?.split(" de ")[0] ?? "";
  const label = name ? `${name.charAt(0).toUpperCase()}${name.slice(1)}` : "Mês";
  return month === currentMonth() ? `${label} até agora` : label;
}

function leftoverCopy(confirmed: number, projected: number): string {
  const delta = confirmed - projected;
  if (delta > 0) return `${formatCurrency(delta)} a mais que o previsto`;
  if (delta < 0) return `${formatCurrency(-delta)} a menos que o previsto`;
  return "igual ao previsto";
}

function leftoverTone(confirmed: number, projected: number): string {
  const delta = confirmed - projected;
  if (delta > 0) return "is-in";
  if (delta < 0) return "is-short";
  return "";
}

export default function MonthSummary({
  month,
  received,
  paid,
  confirmed,
  plannedIncome,
  plannedExpenses,
  projected,
}: MonthSummaryProps) {
  const missing = confirmed < 0;

  return (
    <section className="month-summary">
      <div className="month-summary-card">
        <h2 className="month-summary-heading">{monthHeading(month)}</h2>

        <MonthMeter
          label="Recebido"
          actual={received}
          planned={plannedIncome}
          variant="in"
        />

        <MonthMeter
          label="Pago"
          actual={paid}
          planned={plannedExpenses}
          variant="out"
        />

        <div className="month-summary-leftover">
          <span className="month-summary-meter-label">
            {missing ? "Faltou no mês" : "Sobrou no mês"}
          </span>
          <strong className={`month-summary-leftover-value${missing ? " is-out" : ""}`}>
            {formatCurrency(confirmed)}
          </strong>
          <p className={`month-summary-meter-delta ${leftoverTone(confirmed, projected)}`.trim()}>
            {leftoverCopy(confirmed, projected)}
          </p>
        </div>
      </div>
    </section>
  );
}
