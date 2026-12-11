import { todayLocal } from "../../../utils/formatters";

interface DateInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  "aria-invalid"?: boolean;
  defaultToday?: boolean;
}

function DateInput({
  id,
  value,
  onChange,
  "aria-invalid": ariaInvalid,
  defaultToday = false,
}: DateInputProps) {
  return (
    <input
      id={id}
      type="date"
      value={value}
      aria-invalid={ariaInvalid}
      onFocus={() => {
        if (defaultToday && !value) onChange(todayLocal());
      }}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default DateInput;
