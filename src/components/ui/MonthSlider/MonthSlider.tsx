import { ChevronLeft, ChevronRight } from "lucide-react";

import { useMonthStore } from "../../../stores/monthStore";
import { keyToDate, shiftMonth } from "../../../utils/monthUtils";

import "./MonthSlider.css";

interface MonthSliderProps {
  inactive?: boolean;
}

function MonthSlider({ inactive = false }: MonthSliderProps) {
  const activeMonth = useMonthStore((state) => state.activeMonth);
  const setActiveMonth = useMonthStore((state) => state.setActiveMonth);
  const label = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" })
    .format(keyToDate(activeMonth))
    .replace(" de ", " ")
    .replace(/^\p{L}/u, (letter) => letter.toUpperCase());

  return (
    <div className={`month-stepper${inactive ? " is-inactive" : ""}`}>
      <button
        type="button"
        className="month-stepper-arrow"
        aria-label="Mês anterior"
        disabled={inactive}
        onClick={() => setActiveMonth(shiftMonth(activeMonth, -1))}
      >
        <ChevronLeft size={18} strokeWidth={2} />
      </button>
      <span className="month-stepper-label">{label}</span>
      <button
        type="button"
        className="month-stepper-arrow"
        aria-label="Próximo mês"
        disabled={inactive}
        onClick={() => setActiveMonth(shiftMonth(activeMonth, 1))}
      >
        <ChevronRight size={18} strokeWidth={2} />
      </button>
    </div>
  );
}

export default MonthSlider;
