import { Calendar } from "lucide-react";
import { useRef } from "react";

import { formatDate } from "../../../utils/formatters";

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
  const inputRef = useRef<HTMLInputElement>(null);
  const label = value ? (formatDate(value) ?? value) : "Nenhuma data selecionada";

  const openPicker = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try {
      input.showPicker();
    } catch {
      input.click();
    }
  };

  return (
    <div className="date-input-field">
      <button
        type="button"
        id={id}
        className={`date-input${value ? "" : " date-input-empty"}`}
        aria-invalid={ariaInvalid}
        aria-haspopup="dialog"
        onClick={openPicker}
      >
        <span>{label}</span>
        <Calendar size={16} aria-hidden="true" />
      </button>
      <input
        ref={inputRef}
        className="date-input-native"
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export default DateInput;
