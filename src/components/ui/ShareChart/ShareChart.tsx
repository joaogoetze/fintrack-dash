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
}: ShareChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const navigate = useNavigate();
  const open = (href?: string) => {
    if (href) navigate(href);
  };
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const groups = [...new Set(slices.map((slice) => slice.group ?? slice.label))];
  const groupColor = new Map(groups.map((group, index) => [group, COLORS[index % COLORS.length]]));
  const colored = slices.map((slice) => ({
    ...slice,
    color: groupColor.get(slice.group ?? slice.label) ?? COLORS[0],
    percent: total > 0 ? Math.round((slice.value / total) * 100) : 0,
  }));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const gap = colored.length > 1 ? 3 : 0;
  const arcs = colored.reduce<{ color: string; length: number; offset: number; span: number }[]>((list, slice) => {
    const used = list.reduce((sum, arc) => sum + arc.span, 0);
    const span = (slice.value / total) * circumference;
    const inset = span > gap * 2 ? gap : 0;
    return [...list, { color: slice.color, length: span - inset, offset: used + inset / 2, span }];
  }, []);

  const wedges = colored.reduce<{ path: string; end: number }[]>((list, slice) => {
    const used = list.length === 0
      ? -Math.PI / 2
      : list[list.length - 1].end;
    const sweep = (slice.value / total) * Math.PI * 2;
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

  return (
    <section className="share-chart">
      <div className="share-chart-header">
        <div className="share-chart-heading">
          {titleHref ? (
            <Link to={titleHref} className="dashboard-section-title share-chart-title-link">{title}</Link>
          ) : (
            <h2 className="dashboard-section-title">{title}</h2>
          )}
          {subtitle && <p className="share-chart-subtitle">{subtitle}</p>}
        </div>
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
      {total <= 0 ? (
        <p className="share-chart-empty">{empty}</p>
      ) : (
        <div className="share-chart-body" onMouseLeave={() => setActive(null)}>
          {variant === "donut" ? (
            <div className="share-chart-figure donut">
              <svg viewBox="0 0 160 160" className="share-chart-svg">
                {arcs.map((arc, index) => (
                  <circle
                    key={`${colored[index].group ?? colored[index].label}-${colored[index].pending ? "pending" : "paid"}`}
                    className={`${active === index ? "is-on" : active === null ? "" : "is-dim"}${colored[index].pending ? " is-pending" : ""}${colored[index].href ? " is-link" : ""}`}
                    cx="80"
                    cy="80"
                    r={radius}
                    stroke={arc.color}
                    strokeDasharray={`${arc.length} ${circumference - arc.length}`}
                    strokeDashoffset={-arc.offset}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => open(colored[index].href)}
                  >
                    <title>{`${colored[index].label} ${formatCurrency(colored[index].value)}`}</title>
                  </circle>
                ))}
              </svg>
              <div className="share-chart-center">
                <span className="share-chart-center-label">
                  {active === null ? "Total" : colored[active].label}
                </span>
                <span className="share-chart-center-value">
                  {formatCurrency(active === null ? total : colored[active].value)}
                </span>
              </div>
            </div>
          ) : (
            <div className="share-chart-figure pie">
              <svg viewBox="0 0 160 160" className="share-chart-pie">
                {colored.length === 1 ? (
                  <circle
                    cx="80"
                    cy="80"
                    r="72"
                    fill={colored[0].color}
                    className={`${colored[0].pending ? "is-pending" : ""}${colored[0].href ? " is-link" : ""}`.trim() || undefined}
                    onMouseEnter={() => setActive(0)}
                    onClick={() => open(colored[0].href)}
                  >
                    <title>{`${colored[0].label} ${formatCurrency(colored[0].value)}`}</title>
                  </circle>
                ) : wedges.map((wedge, index) => (
                  <path
                    key={`${colored[index].group ?? colored[index].label}-${colored[index].pending ? "pending" : "paid"}`}
                    d={wedge.path}
                    fill={colored[index].color}
                    className={`${active === index ? "is-on" : active === null ? "" : "is-dim"}${colored[index].pending ? " is-pending" : ""}${colored[index].href ? " is-link" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => open(colored[index].href)}
                  >
                    <title>{`${colored[index].label} ${formatCurrency(colored[index].value)}`}</title>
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
                  {formatCurrency(slice.value)} · {slice.percent}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default ShareChart;
