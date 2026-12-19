import { todayLocal } from "../../../utils/formatters";

import "./DateInput.css";

interface DateInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  "aria-invalid"?: boolean;
}

function DateInput({
  id,
  value,
  onChange,
  "aria-invalid": ariaInvalid,
}: DateInputProps) {
  if (!value) {
    return (
      <button
        type="button"
        id={id}
        className="date-input date-input-empty"
        aria-invalid={ariaInvalid}
        onClick={() => onChange(todayLocal())}
      >
        Nenhuma data selecionada
      </button>
    );
  }

  return (
    <input
      id={id}
      className="date-input"
      type="date"
      value={value}
      aria-invalid={ariaInvalid}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default DateInput;
