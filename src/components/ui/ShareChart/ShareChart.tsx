import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { formatCurrency } from "../../../utils/formatters";

import "./ShareChart.css";

const COLORS = [
  "#5fba72",
  "#c4a35a",
  "#6a9eb5",
  "#8fd4a3",
  "#d08a6a",
  "#7d9a62",
  "#b7c4a3",
  "#4e8b5a",
  "#8f7d62",
  "#3d6b78",
  "#c47a8a",
  "#7a8fc4",
  "#c4b06a",
  "#6ab5a8",
  "#b57a9e",
  "#8aaa5a",
  "#d4a06a",
  "#5a8a9a",
  "#a67c52",
  "#6b9e8a",
  "#c46a6a",
  "#8a7ab5",
  "#9aaa4e",
  "#4e7a8b",
  "#c49a7a",
  "#5a9a6a",
  "#b58a4e",
  "#6a7a9e",
  "#a35a6a",
  "#7aaa8a",
  "#8a6a4e",
  "#4e9a8a",
  "#b56a4e",
  "#6a8a5a",
  "#9a6a8a",
  "#5a7a4e",
  "#c4a88a",
  "#4e6a7a",
  "#8aaa7a",
  "#a34e5a",
  "#6a9a4e",
  "#7a6a9a",
  "#b5a05a",
  "#4e8a7a",
  "#c47a5a",
  "#5a6a8a",
  "#9a8a4e",
  "#6aaa9a",
  "#8a5a6a",
  "#7a9a5a",
];

export type ShareSlice = {
  label: string;
  value: number;
  href?: string;
  group?: string;
  pending?: boolean;
};

export type ShareChartOption = {
  value: string;
  label: string;
};

interface ShareChartProps {
  title: string;
  subtitle?: string;
  slices: ShareSlice[];
  empty: string;
  variant: "donut" | "pie";
  titleHref?: string;
  action?: { label: string; to: string };
  options?: ShareChartOption[];
  option?: string;
  optionLabel?: string;
  onOptionChange?: (value: string) => void;
  signed?: boolean;
}

function ShareChart({
  title,
  subtitle,
  slices,
  empty,
  variant,
  titleHref,
  action,
  options,
  option,
  optionLabel,
  onOptionChange,
  signed = false,
}: ShareChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const navigate = useNavigate();
  const open = (href?: string) => {
    if (href) navigate(href);
  };
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const positiveTotal = slices.filter((slice) => slice.value > 0).reduce((sum, slice) => sum + slice.value, 0);
  const basis = signed ? positiveTotal : total;
  const groups = [...new Set(slices.map((slice) => slice.group ?? slice.label))];
  const groupColor = new Map(groups.map((group, index) => [group, COLORS[index % COLORS.length]]));
  const colored = slices.map((slice) => ({
    ...slice,
    color: groupColor.get(slice.group ?? slice.label) ?? COLORS[0],
    percent: slice.value > 0 && basis > 0 ? Math.round((slice.value / basis) * 100) : 0,
  }));
  const figure = colored
    .map((slice, index) => ({ slice, index }))
    .filter(({ slice }) => !signed || slice.value > 0);
  const figureTotal = figure.reduce((sum, item) => sum + item.slice.value, 0);
  const isEmpty = signed ? colored.length === 0 : total <= 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const gap = figure.length > 1 ? 3 : 0;
  const arcs = figure.reduce<{ color: string; length: number; offset: number; span: number }[]>((list, item) => {
    const used = list.reduce((sum, arc) => sum + arc.span, 0);
    const span = figureTotal > 0 ? (item.slice.value / figureTotal) * circumference : 0;
    const inset = span > gap * 2 ? gap : 0;
    return [...list, { color: item.slice.color, length: span - inset, offset: used + inset / 2, span }];
  }, []);

  const wedges = figure.reduce<{ path: string; end: number }[]>((list, item) => {
    const used = list.length === 0
      ? -Math.PI / 2
      : list[list.length - 1].end;
    const sweep = figureTotal > 0 ? (item.slice.value / figureTotal) * Math.PI * 2 : 0;
    const start = used;
    const end = used + sweep;
    const radiusPie = 72;
    const x1 = 80 + radiusPie * Math.cos(start);
    const y1 = 80 + radiusPie * Math.sin(start);
    const x2 = 80 + radiusPie * Math.cos(end);
    const y2 = 80 + radiusPie * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    const path = `M 80 80 L ${x1} ${y1} A ${radiusPie} ${radiusPie} 0 ${large} 1 ${x2} ${y2} Z`;
    return [...list, { path, end: used + sweep }];
  }, []);

  const hasHeader = Boolean(subtitle || (options && options.length > 0) || action);

  return (
    <section className="share-chart-section">
      <div className="share-chart">
      <div className="share-chart-top">
        {titleHref ? (
          <Link to={titleHref} className="share-chart-title dashboard-section-link">{title}</Link>
        ) : (
          <h2 className="share-chart-title">{title}</h2>
        )}
      {hasHeader && (
      <div className="share-chart-header">
        {subtitle && <p className="share-chart-subtitle">{subtitle}</p>}
        {options && options.length > 0 && (
          <div className="share-chart-switch" role="radiogroup" aria-label={optionLabel ?? title}>
            {options.map((item) => (
              <button
                key={item.value}
                type="button"
                role="radio"
                aria-checked={option === item.value}
                className={`share-chart-switch-btn${option === item.value ? " is-active" : ""}`}
                onClick={() => onOptionChange?.(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        {action && (
          <Link to={action.to} className="share-chart-action">{action.label}</Link>
        )}
      </div>
      )}
      </div>
      {isEmpty ? (
        <p className="share-chart-empty">{empty}</p>
      ) : (
        <div className="share-chart-body" onMouseLeave={() => setActive(null)}>
          {figureTotal <= 0 ? null : variant === "donut" ? (
            <div className="share-chart-figure donut">
              <svg viewBox="0 0 160 160" className="share-chart-svg">
                {arcs.map((arc, index) => (
                  <circle
                    key={`${figure[index].slice.group ?? figure[index].slice.label}-${figure[index].slice.pending ? "pending" : "paid"}`}
                    className={`${active === figure[index].index ? "is-on" : active === null ? "" : "is-dim"}${figure[index].slice.pending ? " is-pending" : ""}${figure[index].slice.href ? " is-link" : ""}`}
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke={arc.color}
                    strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                    strokeDashoffset={-arc.offset}
                    onMouseEnter={() => setActive(figure[index].index)}
                    onClick={() => open(figure[index].slice.href)}
                  >
                    <title>{`${figure[index].slice.label} ${formatCurrency(figure[index].slice.value)}`}</title>
                  </circle>
                ))}
              </svg>
              <div className="share-chart-center">
                <span className="share-chart-center-label">
                  {active === null ? "Total" : colored[active].label}
                </span>
                <span className="share-chart-center-value">
                  {formatCurrency(active === null ? basis : colored[active].value)}
                </span>
              </div>
            </div>
          ) : (
            <div className="share-chart-figure pie">
              <svg viewBox="0 0 160 160" className="share-chart-pie">
                {figure.length === 1 ? (
                  <circle
                    cx="80"
                    cy="80"
                    r="72"
                    fill={figure[0].slice.color}
                    className={`${figure[0].slice.pending ? "is-pending" : ""}${figure[0].slice.href ? " is-link" : ""}`.trim() || undefined}
                    onMouseEnter={() => setActive(figure[0].index)}
                    onClick={() => open(figure[0].slice.href)}
                  >
                    <title>{`${figure[0].slice.label} ${formatCurrency(figure[0].slice.value)}`}</title>
                  </circle>
                ) : wedges.map((wedge, index) => (
                  <path
                    key={`${figure[index].slice.group ?? figure[index].slice.label}-${figure[index].slice.pending ? "pending" : "paid"}`}
                    d={wedge.path}
                    fill={figure[index].slice.color}
                    className={`${active === figure[index].index ? "is-on" : active === null ? "" : "is-dim"}${figure[index].slice.pending ? " is-pending" : ""}${figure[index].slice.href ? " is-link" : ""}`}
                    onMouseEnter={() => setActive(figure[index].index)}
                    onClick={() => open(figure[index].slice.href)}
                  >
                    <title>{`${figure[index].slice.label} ${formatCurrency(figure[index].slice.value)}`}</title>
                  </path>
                ))}
              </svg>
            </div>
          )}
          <ul className="share-chart-legend">
            {colored.map((slice, index) => (
              <li
                key={`${slice.group ?? slice.label}-${index}`}
                className={`${active === index ? "is-active" : active === null ? "" : "is-dim"}${slice.pending ? " is-pending" : ""}${slice.href ? " is-link" : ""}`}
                onMouseEnter={() => setActive(index)}
                onClick={() => open(slice.href)}
              >
                <span
                  className={`share-chart-swatch${slice.pending ? " is-pending" : ""}`}
                  style={slice.pending
                    ? { borderColor: slice.color }
                    : { background: slice.color }}
                />
                <span className="share-chart-label">{slice.label}</span>
                <span className="share-chart-value">
                  {slice.value > 0 ? `${formatCurrency(slice.value)} · ${slice.percent}%` : formatCurrency(slice.value)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
    </section>
  );
}

export default ShareChart;
