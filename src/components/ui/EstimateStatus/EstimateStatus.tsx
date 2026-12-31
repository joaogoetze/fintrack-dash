import { estimateView } from "../../../utils/estimateView";

interface EstimateStatusProps {
  spent: number;
  cap: number;
}

function EstimateStatus({ spent, cap }: EstimateStatusProps) {
  const view = estimateView(spent, cap);

  if (view.tone === "over") {
    return (
      <span className="estimate-badge">
        {view.overPercent ? `+${view.overPercent}% acima` : "Acima do previsto"}
      </span>
    );
  }

  if (view.tone === "limit") {
    return <span className="estimate-badge is-limit">No limite</span>;
  }

  if (view.tone === "none") {
    return <p className="estimate-none-copy">Sem previsão</p>;
  }

  return null;
}

export default EstimateStatus;
