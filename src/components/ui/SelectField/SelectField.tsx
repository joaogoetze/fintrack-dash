import type { ReactNode } from "react";

import { ChevronDown } from "lucide-react";

import "./SelectField.css";

interface SelectFieldProps {
  id: string;
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  disabled?: boolean;
  "aria-required"?: boolean;
  "aria-invalid"?: boolean;
}

function SelectField({ id, value, onChange, children, disabled, "aria-required": ariaRequired, "aria-invalid": ariaInvalid }: SelectFieldProps) {
  return (
    <div className="select-wrapper">
      <select id={id} value={value} onChange={onChange} disabled={disabled} aria-required={ariaRequired} aria-invalid={ariaInvalid}>
        {children}
      </select>
      <span className="select-chevron">
        <ChevronDown size={16} />
      </span>
    </div>
  );
}

export default SelectField;
