import SelectField from "../SelectField/SelectField";

import "./MonthField.css";

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

interface MonthFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  "aria-invalid"?: boolean;
}

function MonthField({ id, value, onChange, "aria-invalid": ariaInvalid }: MonthFieldProps) {
  const [yearPart, monthPart] = value.split("-");
  const month = monthPart || "01";
  const year = Number(yearPart) || new Date().getFullYear();
  const currentYear = new Date().getFullYear();
  const years = new Set<number>();
  for (let offset = -2; offset <= 5; offset += 1) {
    years.add(currentYear + offset);
  }
  years.add(year);
  const yearOptions = [...years].sort((a, b) => a - b);

  const emit = (nextMonth: string, nextYear: number) => {
    onChange(`${nextYear}-${nextMonth}`);
  };

  return (
    <div className="month-field">
      <SelectField
        id={`${id}-month`}
        value={month}
        onChange={(e) => emit(e.target.value, year)}
        aria-required
        aria-invalid={ariaInvalid}
      >
        {MONTHS.map((label, index) => (
          <option key={label} value={String(index + 1).padStart(2, "0")}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        id={`${id}-year`}
        value={year}
        onChange={(e) => emit(month, Number(e.target.value))}
        aria-invalid={ariaInvalid}
      >
        {yearOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </SelectField>
    </div>
  );
}

export default MonthField;
