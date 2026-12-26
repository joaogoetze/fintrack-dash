export type EstimateTone = "ok" | "limit" | "over" | "none";
export type EstimateHeat = "ok" | "warn" | "hot" | "danger" | "none";

export type EstimateView = {
  tone: EstimateTone;
  heat: EstimateHeat;
  usedPercent: number | null;
  overPercent: number | null;
  surplus: number;
  barWidth: number;
};

function heatFromRatio(ratio: number): EstimateHeat {
  if (ratio >= 0.9) return "danger";
  if (ratio >= 0.8) return "hot";
  if (ratio >= 0.7) return "warn";
  return "ok";
}

export function estimateView(spent: number, cap: number): EstimateView {
  if (!(cap > 0)) {
    return {
      tone: "none",
      heat: "none",
      usedPercent: null,
      overPercent: null,
      surplus: 0,
      barWidth: 0,
    };
  }

  const ratio = spent / cap;
  const usedPercent = Math.round(ratio * 100);
  const heat = heatFromRatio(ratio);

  if (spent > cap) {
    return {
      tone: "over",
      heat,
      usedPercent,
      overPercent: Math.round(((spent - cap) / cap) * 100),
      surplus: spent - cap,
      barWidth: 100,
    };
  }

  if (spent === cap) {
    return {
      tone: "limit",
      heat,
      usedPercent: 100,
      overPercent: null,
      surplus: 0,
      barWidth: 100,
    };
  }

  return {
    tone: "ok",
    heat,
    usedPercent,
    overPercent: null,
    surplus: 0,
    barWidth: Math.min(100, Math.max(0, usedPercent)),
  };
}
