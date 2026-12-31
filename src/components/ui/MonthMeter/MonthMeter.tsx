import type { ReactNode } from "react";

import { formatCurrency } from "../../../utils/formatters";

import "./MonthMeter.css";

interface MeterScale {
  fill: number;
  mark: number | null;
  overflow: number;
}

function meterScale(actual: number, planned: number): MeterScale {
  if (!(planned > 0)) {
    return { fill: actual > 0 ? 100 : 0, mark: null, overflow: 0 };
  }
  if (actual > planned) {
    return {
      fill: 100,
      mark: (planned / actual) * 100,
      overflow: ((actual - planned) / actual) * 100,
    };
  }
  return {
    fill: Math.max(0, (actual / planned) * 100),
    mark: 100,
    overflow: 0,
  };
}

function plannedDeltaCopy(actual: number, planned: number): string | null {
  if (!(planned > 0)) return null;
  const delta = actual - planned;
  if (delta > 0) {
    return `${formatCurrency(delta)} acima do previsto de ${formatCurrency(planned)}`;
  }
  if (delta < 0) {
    return `${formatCurrency(-delta)} abaixo do previsto de ${formatCurrency(planned)}`;
  }
  return `igual ao previsto de ${formatCurrency(planned)}`;
}

interface MonthMeterProps {
  label: string;
  actual: number;
  planned: number;
  variant: "in" | "out";
  badge?: ReactNode;
}

function MonthMeter({ label, actual, planned, variant, badge }: MonthMeterProps) {
  const scale = meterScale(actual, planned);
  const copy = plannedDeltaCopy(actual, planned);
  const over = planned > 0 && actual > planned;
  const copyTone = variant === "in" ? "is-in" : over ? "is-over" : "";
  const showFoot = Boolean(badge) || Boolean(copy);

  return (
    <div className="month-summary-meter">
      <div className="month-summary-meter-top">
        <span className="month-summary-meter-label">{label}</span>
        <strong className="month-summary-meter-value">{formatCurrency(actual)}</strong>
      </div>
      <div className={`month-summary-bar is-${variant}`} aria-hidden="true">
        {variant === "out" && over ? (
          <>
            <div
              className="month-summary-bar-fill is-neutral"
              style={{ width: `${scale.mark ?? 0}%` }}
            />
            <div
              className="month-summary-bar-fill is-over"
              style={{ width: `${scale.overflow}%` }}
            />
          </>
        ) : (
          <div
            className={`month-summary-bar-fill is-${variant}`}
            style={{ width: `${scale.fill}%` }}
          />
        )}
        {over && scale.mark != null && (
          <span
            className="month-summary-bar-mark"
            style={{ left: `${scale.mark}%` }}
          />
        )}
      </div>
      {showFoot && (
        <div className="month-summary-meter-foot">
          {badge}
          {copy && (
            <p className={`month-summary-meter-delta ${copyTone}`.trim()}>{copy}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default MonthMeter;
